-- Contact inbox: public submissions, staff-only reading and deletion.
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 5 AND 3000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, DELETE ON public.contact_messages TO authenticated;

DROP POLICY IF EXISTS contact_messages_public_insert ON public.contact_messages;
CREATE POLICY contact_messages_public_insert
ON public.contact_messages FOR INSERT TO anon, authenticated
WITH CHECK (
  char_length(trim(name)) BETWEEN 1 AND 80
  AND char_length(trim(email)) BETWEEN 3 AND 254
  AND char_length(trim(message)) BETWEEN 5 AND 3000
);

DROP POLICY IF EXISTS contact_messages_staff_select ON public.contact_messages;
CREATE POLICY contact_messages_staff_select
ON public.contact_messages FOR SELECT TO authenticated
USING (public.is_staff());

DROP POLICY IF EXISTS contact_messages_staff_delete ON public.contact_messages;
CREATE POLICY contact_messages_staff_delete
ON public.contact_messages FOR DELETE TO authenticated
USING (public.is_staff());

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at
ON public.contact_messages (created_at DESC);
