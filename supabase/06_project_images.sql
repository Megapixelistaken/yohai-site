-- Optional screenshot for each project, shown on the Home card stack.
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS image_url TEXT
  CHECK (image_url IS NULL OR image_url ~* '^https?://');
