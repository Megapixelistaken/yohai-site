-- ============================================================================
-- 02_security.sql — Row-Level Security (RLS) & Privilege Escalation Guards
-- Project: Yohai Is a Dev
-- Run ONLY after verifying existing policies in your Supabase project.
-- ============================================================================

-- Enable RLS across all platform tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_links ENABLE ROW LEVEL SECURITY;

-- Grant base schema access to anon & authenticated roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.profiles, public.projects, public.community_posts, public.site_links TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.profiles, public.projects, public.community_posts, public.site_links TO authenticated;

-- Trigger to block non-staff/non-owner from directly mutating role or is_banned
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
BEGIN
  -- Allow service_role or internal postgres sessions
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();

  -- Protect role changes: only owner can modify role
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF caller_role IS DISTINCT FROM 'owner' THEN
      RAISE EXCEPTION 'Only the Owner can modify user roles.';
    END IF;
    IF OLD.role = 'owner' AND NEW.role <> 'owner' THEN
      RAISE EXCEPTION 'The Owner role cannot be downgraded.';
    END IF;
  END IF;

  -- Protect is_banned changes: staff can ban standard users; only owner can ban admins
  IF NEW.is_banned IS DISTINCT FROM OLD.is_banned THEN
    IF caller_role NOT IN ('admin', 'owner') THEN
      RAISE EXCEPTION 'Only Admin or Owner can modify ban status.';
    END IF;
    IF OLD.role = 'owner' THEN
      RAISE EXCEPTION 'The Owner account cannot be banned.';
    END IF;
    IF OLD.role = 'admin' AND caller_role <> 'owner' THEN
      RAISE EXCEPTION 'Only the Owner can ban or unban an Admin.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_sensitive_columns
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.guard_profile_sensitive_columns();

-- ============================================================================
-- RLS POLICIES (Idempotent creation using pg_policies check)
-- ============================================================================

DO $$
BEGIN
  -- PROFILES
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_select_public') THEN
    CREATE POLICY profiles_select_public ON public.profiles FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_update_own_or_staff') THEN
    CREATE POLICY profiles_update_own_or_staff ON public.profiles FOR UPDATE
    USING (auth.uid() = id OR public.is_staff())
    WITH CHECK (auth.uid() = id OR public.is_staff());
  END IF;

  -- PROJECTS (Public read; Staff insert/update/delete)
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_select_public') THEN
    CREATE POLICY projects_select_public ON public.projects FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_insert_staff') THEN
    CREATE POLICY projects_insert_staff ON public.projects FOR INSERT
    WITH CHECK (public.is_staff());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_update_staff') THEN
    CREATE POLICY projects_update_staff ON public.projects FOR UPDATE
    USING (public.is_staff())
    WITH CHECK (public.is_staff());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_delete_staff') THEN
    CREATE POLICY projects_delete_staff ON public.projects FOR DELETE
    USING (public.is_staff());
  END IF;

  -- COMMUNITY POSTS (Public read; Non-banned users insert own; Author or Staff delete)
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'community_posts' AND policyname = 'posts_select_public') THEN
    CREATE POLICY posts_select_public ON public.community_posts FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'community_posts' AND policyname = 'posts_insert_active_user') THEN
    CREATE POLICY posts_insert_active_user ON public.community_posts FOR INSERT
    WITH CHECK (
      auth.uid() = author_id
      AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid() AND p.is_banned = FALSE
      )
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'community_posts' AND policyname = 'posts_delete_author_or_staff') THEN
    CREATE POLICY posts_delete_author_or_staff ON public.community_posts FOR DELETE
    USING (auth.uid() = author_id OR public.is_staff());
  END IF;

  -- SITE LINKS (Public read; Authenticated non-banned users can suggest; Staff manage all)
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'site_links' AND policyname = 'site_links_select_public') THEN
    CREATE POLICY site_links_select_public ON public.site_links FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'site_links' AND policyname = 'site_links_insert_auth') THEN
    CREATE POLICY site_links_insert_auth ON public.site_links FOR INSERT
    WITH CHECK (
      auth.uid() = created_by
      AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid() AND p.is_banned = FALSE
      )
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'site_links' AND policyname = 'site_links_update_owner') THEN
    CREATE POLICY site_links_update_owner ON public.site_links FOR UPDATE
    USING (public.my_role() = 'owner')
    WITH CHECK (public.my_role() = 'owner');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'site_links' AND policyname = 'site_links_delete_staff') THEN
    CREATE POLICY site_links_delete_staff ON public.site_links FOR DELETE
    USING (public.is_staff());
  END IF;
END $$;
