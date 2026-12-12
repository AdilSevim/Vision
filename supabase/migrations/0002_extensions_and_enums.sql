create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists vector with schema extensions;

create schema vision_private;
revoke all on schema vision_private from public, anon, authenticated;

create type public.availability_status as enum (
  'verified_current', 'customer_reported', 'catalog_listed', 'ai_likely', 'stale', 'unavailable'
);
create type public.availability_source as enum (
  'merchant', 'customer_feedback', 'request_reply', 'ai', 'import'
);
create type public.feedback_reason as enum (
  'out_of_stock', 'not_sold_here', 'different_product', 'closed', 'other'
);
create type public.request_status as enum (
  'pending', 'yes', 'not_now', 'dont_sell', 'later', 'expired'
);

create function vision_private.require_user(p_merchant boolean default false)
returns uuid
language plpgsql stable
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_role public.user_role;
begin
  select p.role into v_role from public.profiles p where p.id = v_user;
  if v_role is null then
    raise exception 'Oturum açmanız gerekiyor.' using errcode = '42501';
  end if;
  if p_merchant and v_role <> 'merchant' then
    raise exception 'Bu işlemi yalnızca esnaf hesabı yapabilir.' using errcode = '42501';
  end if;
  return v_user;
end;
$$;
