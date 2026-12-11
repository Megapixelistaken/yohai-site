# Supabase Database Setup & Migration Guide

This directory contains idempotent SQL scripts tailored to the **Yohai Is a Dev** schema (`profiles`, `projects`, `community_posts`, `site_links`).

## Execution Order in Supabase SQL Editor

1. **Inspect Existing Objects First**: Before running any migration, verify your existing tables and policies in **Table Editor** and **Authentication → Policies**.
2. `01_schema.sql` — Verifies the four core tables (`profiles`, `projects`, `community_posts`, `site_links`) and creates performance indexes without dropping or resetting existing data.
3. `03_functions.sql` — Ensures `my_role()`, `is_staff()`, `manage_admin(target_user, make_admin)`, `manage_ban(target_user, ban)`, and `handle_new_user()` are properly defined with `SECURITY DEFINER`.
4. `02_security.sql` — Enables Row-Level Security (RLS), attaches the column-level privilege guard trigger on `profiles`, and creates non-duplicate policies.
5. `04_storage.sql` — Optional public `avatars` storage bucket setup.

## Assigning Your Owner Account

After signing up through the website UI, promote your account to `owner` once via the Supabase SQL Editor:

```sql
UPDATE public.profiles
SET role = 'owner'
WHERE id = 'YOUR-USER-UUID-HERE';
```


## Contact Form Inbox

Run `05_contact_messages.sql` in the Supabase SQL Editor after the core setup. It creates the private contact inbox:
- Visitors can submit a name, email address and message without signing in.
- Only authenticated Admin/Owner accounts can read or delete messages.
- Messages appear in **Admin Panel → Messages**.
