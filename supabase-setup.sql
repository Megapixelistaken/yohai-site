-- Yohai Is a Dev — להריץ פעם אחת ב-Supabase SQL Editor.
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique,
 role text not null default 'user' check (role in ('user','admin','owner')),
 is_banned boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(), title text not null, description text default '', url text,
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
create table if not exists public.site_links (
 id uuid primary key default gen_random_uuid(), title text not null, description text default '', url text,
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
create table if not exists public.community_posts (
 id uuid primary key default gen_random_uuid(), body text not null check (char_length(body) between 1 and 1200),
 author_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now()
);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,username) values(new.id,coalesce(nullif(new.raw_user_meta_data->>'username',''),split_part(new.email,'@',1))); return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
create or replace function public.my_role() returns text language sql stable security definer set search_path=public as $$ select role from public.profiles where id=auth.uid() and is_banned=false $$;
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path=public as $$ select coalesce(public.my_role() in ('owner','admin'),false) $$;
-- SECURITY FIX: the caller's role/ban status is now read without the
-- is_banned=false filter that let a banned caller's lookup return NULL.
-- NULL compared with <> / NOT IN is NULL, and PL/pgSQL treats a NULL IF
-- condition as false, which silently skipped the permission check below.
-- Both functions now test caller_role/caller_banned with IS NULL / IS NOT
-- FALSE, which can never be bypassed this way.
create or replace function public.manage_admin(target_user uuid, make_admin boolean) returns void language plpgsql security definer set search_path=public as $$
declare caller_role text; caller_banned boolean;
begin
  select role, is_banned into caller_role, caller_banned from public.profiles where id=auth.uid();
  if caller_role is null or caller_banned is not false or caller_role <> 'owner' then
    raise exception 'Only the owner can manage admins';
  end if;
  update public.profiles set role=case when make_admin then 'admin' else 'user' end where id=target_user and role<>'owner';
end; $$;
create or replace function public.manage_ban(target_user uuid, ban boolean) returns void language plpgsql security definer set search_path=public as $$
declare actor_role text; actor_banned boolean; target_role text;
begin
  select role, is_banned into actor_role, actor_banned from public.profiles where id=auth.uid();
  if actor_role is null or actor_banned is not false or actor_role not in ('owner','admin') then
    raise exception 'Not allowed';
  end if;
  if target_user = auth.uid() then raise exception 'Cannot ban your own account'; end if;
  select role into target_role from public.profiles where id=target_user;
  if target_role is null then raise exception 'Target user profile does not exist.'; end if;
  if target_role='owner' then raise exception 'Cannot ban owner'; end if;
  if target_role='admin' and actor_role<>'owner' then raise exception 'Only owner can manage admins'; end if;
  update public.profiles set is_banned=ban where id=target_user;
end; $$;
revoke execute on function public.manage_admin(uuid,boolean) from public;
revoke execute on function public.manage_ban(uuid,boolean) from public;
grant execute on function public.manage_admin(uuid,boolean) to authenticated;
grant execute on function public.manage_ban(uuid,boolean) to authenticated;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.site_links enable row level security;
alter table public.community_posts enable row level security;
drop policy if exists "profiles readable" on public.profiles;
create policy "profiles readable" on public.profiles for select to anon,authenticated using (true);
drop policy if exists "user updates own username" on public.profiles;
revoke update on public.profiles from authenticated;
grant update(username) on public.profiles to authenticated;
create policy "user updates own username" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
drop policy if exists "projects public read" on public.projects;
create policy "projects public read" on public.projects for select to anon,authenticated using (true);
drop policy if exists "staff manage projects" on public.projects;
create policy "staff manage projects" on public.projects for all to authenticated using (public.is_staff()) with check (public.is_staff());
drop policy if exists "links public read" on public.site_links;
create policy "links public read" on public.site_links for select to anon,authenticated using (true);
drop policy if exists "staff manage links" on public.site_links;
create policy "staff manage links" on public.site_links for all to authenticated using (public.is_staff()) with check (public.is_staff());
drop policy if exists "posts public read" on public.community_posts;
create policy "posts public read" on public.community_posts for select to anon,authenticated using (true);
drop policy if exists "active users create posts" on public.community_posts;
create policy "active users create posts" on public.community_posts for insert to authenticated with check (author_id=auth.uid() and public.my_role() is not null);
drop policy if exists "authors or staff delete posts" on public.community_posts;
create policy "authors or staff delete posts" on public.community_posts for delete to authenticated using (author_id=auth.uid() or public.is_staff());
-- לאחר יצירת חשבון באתר, החליפו את כתובת האימייל בשורה הבאה והריצו בנפרד כדי להפוך את החשבון שלכם לבעלים:
-- update public.profiles set role='owner' where id=(select id from auth.users where email='YOUR_EMAIL_HERE');
