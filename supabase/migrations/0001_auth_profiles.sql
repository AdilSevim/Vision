-- Vision · 0001 · Accounts foundation
-- Owned by: Claude (mobile app depends on it). Everything after 0001 is built
-- from docs/CHATGPT_DATABASE_BRIEF.md.
--
-- One profile per auth user. Role decides which app the user sees:
--   customer → Vision Search, merchant → Vision Business.

create type public.user_role as enum ('customer', 'merchant');

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        public.user_role not null default 'customer',
  full_name   text check (char_length(full_name) <= 120),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'One row per auth user. Created by handle_new_user().';

-- Keep updated_at honest on every table that has it.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create the profile from sign-up metadata ({ full_name, role }).
-- security definer: runs as owner so it can write while the user has no session yet.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'role' = 'merchant'
         then 'merchant'::public.user_role
         else 'customer'::public.user_role end,
    nullif(left(trim(new.raw_user_meta_data ->> 'full_name'), 120), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row level security: a user sees and edits only their own profile.
alter table public.profiles enable row level security;

create policy "profiles: read own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles: update own name"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Role is chosen once at sign-up. Users may not flip it themselves.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;
