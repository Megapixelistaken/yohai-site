-- ============================================================================
-- 03_functions.sql — Verified Role Helpers, RPCs & Auth Trigger
-- Project: Yohai Is a Dev
-- Existing functions referenced:
--   - public.is_staff()
--   - public.my_role()
--   - public.manage_admin(target_user UUID, make_admin BOOLEAN)
--   - public.manage_ban(target_user UUID, ban BOOLEAN)
--   - public.handle_new_user()
-- ============================================================================

-- Return caller's role from profiles
CREATE OR REPLACE FUNCTION public.my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.profiles WHERE id = auth.uid()),
    'guest'
  );
$$;

-- Return TRUE if caller is unbanned admin or owner
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_banned = FALSE
      AND role IN ('admin', 'owner')
  );
$$;

-- Owner-only RPC to promote or demote admins
CREATE OR REPLACE FUNCTION public.manage_admin(target_user UUID, make_admin BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
  target_role TEXT;
BEGIN
  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid() AND is_banned = FALSE;
  IF caller_role IS DISTINCT FROM 'owner' THEN
    RAISE EXCEPTION 'Access denied: only the Owner can manage admin privileges.';
  END IF;

  SELECT role INTO target_role FROM public.profiles WHERE id = target_user;
  IF target_role IS NULL THEN
    RAISE EXCEPTION 'Target user profile does not exist.';
  END IF;

  IF target_role = 'owner' THEN
    RAISE EXCEPTION 'Cannot modify the Owner account role.';
  END IF;

  UPDATE public.profiles
  SET role = CASE WHEN make_admin THEN 'admin' ELSE 'user' END
  WHERE id = target_user;
END;
$$;

-- Staff RPC to ban or unban users (Admins cannot ban other Admins or Owner)
CREATE OR REPLACE FUNCTION public.manage_ban(target_user UUID, ban BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
  target_role TEXT;
BEGIN
  -- SECURITY FIX: filtering this lookup by is_banned=FALSE made a banned
  -- caller's caller_role come back NULL. "NULL NOT IN (...)" is NULL, and
  -- PL/pgSQL treats a NULL IF-condition as false, silently skipping this
  -- check and letting a banned user ban/unban/promote anyone (except the
  -- owner). Read the real role+ban status, then check both explicitly.
  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
  IF caller_role IS NULL
     OR caller_role NOT IN ('admin', 'owner')
     OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_banned = TRUE) THEN
    RAISE EXCEPTION 'Access denied: staff privileges required.';
  END IF;

  IF target_user = auth.uid() THEN
    RAISE EXCEPTION 'You cannot ban your own account.';
  END IF;

  SELECT role INTO target_role FROM public.profiles WHERE id = target_user;
  IF target_role IS NULL THEN
    RAISE EXCEPTION 'Target user profile does not exist.';
  END IF;

  IF target_role = 'owner' THEN
    RAISE EXCEPTION 'The Owner account cannot be banned.';
  END IF;

  IF target_role = 'admin' AND caller_role <> 'owner' THEN
    RAISE EXCEPTION 'Only the Owner can ban or unban an Admin.';
  END IF;

  UPDATE public.profiles
  SET is_banned = ban
  WHERE id = target_user;
END;
$$;

-- Automatically provision profile row when a new user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, username, role, is_banned)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'username',
      split_part(NEW.email, '@', 1)
    ),
    'user',
    FALSE
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- Postgres grants EXECUTE on new functions to PUBLIC by default; revoke it
-- explicitly so only the intended roles can ever call these.
REVOKE EXECUTE ON FUNCTION public.manage_admin(UUID, BOOLEAN) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.manage_ban(UUID, BOOLEAN) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.my_role() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.manage_admin(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manage_ban(UUID, BOOLEAN) TO authenticated;
