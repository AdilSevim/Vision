create table public.app_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (name in (
    'onboarding_seen', 'onboarding_done', 'legend_opened', 'help_opened', 'support_sent',
    'tip_dismissed', 'checklist_step', 'call_tapped', 'message_tapped'
  )),
  props jsonb not null default '{}' check (
    jsonb_typeof(props) = 'object' and octet_length(props::text) <= 2048
  ),
  created_at timestamptz not null default now()
);
create index app_events_user_created_idx on public.app_events(user_id, created_at);

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000 and btrim(body) <> ''),
  context jsonb not null default '{}' check (jsonb_typeof(context) = 'object'),
  created_at timestamptz not null default now()
);
create index support_messages_user_created_idx on public.support_messages(user_id, created_at);

alter table public.app_events enable row level security;
alter table public.support_messages enable row level security;
revoke all on public.app_events, public.support_messages from public, anon, authenticated;

create function public.get_my_asked_requests()
returns table (
  request_id uuid, query_text text, product_name text, business_id uuid, business_name text,
  business_phone text, business_lat double precision, business_lng double precision, status text,
  created_at timestamptz, responded_at timestamptz, expires_at timestamptz, is_synthetic boolean
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
begin
  return query
  select pr.id, pr.query_text, p.canonical_name, b.id, b.name, b.phone,
    extensions.st_y(l.geo::extensions.geometry), extensions.st_x(l.geo::extensions.geometry),
    case when pr.status = 'pending' and pr.expires_at <= now() then 'expired' else pr.status::text end,
    pr.created_at, pr.responded_at, pr.expires_at,
    -- "Demo verisi" here answers one question: did a demo shop give this answer? Requests inherit
    -- is_synthetic from shared seed catalog rows (0007), so the shop decides, not the request row.
    b.is_synthetic
  from public.search_events se
  join public.product_requests pr on pr.search_event_id = se.id
  join public.businesses b on b.id = pr.business_id
  left join public.business_locations l on l.business_id = b.id
  left join public.product_registry p on p.id = pr.product_id
  where se.user_id = v_user and pr.created_at >= now() - interval '7 days'
  order by pr.created_at desc, pr.id
  limit 30;
end;
$$;

create function public.get_my_progress()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
  v_role public.user_role;
  v_business uuid;
  v_inventory_count bigint;
  v_verified_count bigint;
  v_requests_pending bigint;
  v_requests_answered bigint;
begin
  select p.role into v_role from public.profiles p where p.id = v_user;
  if v_role = 'merchant' then
    select b.id into v_business from public.businesses b where b.owner_id = v_user;
    select count(*), count(*) filter (where i.availability_status = 'verified_current')
    into v_inventory_count, v_verified_count
    from public.business_inventory i where i.business_id = v_business;
    select count(*) filter (where pr.status = 'pending' and pr.expires_at > now()),
      count(*) filter (where pr.responded_at is not null)
    into v_requests_pending, v_requests_answered
    from public.product_requests pr where pr.business_id = v_business;
    return jsonb_build_object(
      'role', 'merchant', 'has_business', v_business is not null, 'inventory_count', v_inventory_count,
      'verified_count', v_verified_count, 'requests_pending', v_requests_pending,
      'requests_answered', v_requests_answered
    );
  end if;

  select count(*), count(*) filter (where pr.responded_at is not null)
  into v_requests_pending, v_requests_answered
  from public.search_events se join public.product_requests pr on pr.search_event_id = se.id
  where se.user_id = v_user;
  return jsonb_build_object(
    'role', 'customer', 'searches', (select count(*) from public.search_events se where se.user_id = v_user),
    'feedback_given', (select count(*) from public.user_feedback f where f.user_id = v_user),
    'requests_sent', v_requests_pending, 'requests_answered', v_requests_answered
  );
end;
$$;

create function public.log_app_event(p_name text, p_props jsonb default '{}')
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
  v_now timestamptz;
  v_day_start timestamptz;
begin
  if p_name is null or p_name not in (
    'onboarding_seen', 'onboarding_done', 'legend_opened', 'help_opened', 'support_sent',
    'tip_dismissed', 'checklist_step', 'call_tapped', 'message_tapped'
  ) then
    raise exception 'Uygulama olayı geçersiz.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_props) is distinct from 'object' or octet_length(p_props::text) > 2048 then
    raise exception 'Olay ayrıntıları geçersiz.' using errcode = '22023';
  end if;

  -- Serialize the quota check and insert for each user.
  perform pg_advisory_xact_lock(173730, hashtext(v_user::text));
  v_now := clock_timestamp();
  v_day_start := date_trunc('day', v_now, 'UTC');
  if (select count(*) from public.app_events e
      where e.user_id = v_user and e.created_at >= v_day_start
        and e.created_at < v_day_start + interval '24 hours') >= 300 then
    return;
  end if;
  insert into public.app_events(user_id, name, props, created_at)
  values (v_user, p_name, p_props, v_now);
end;
$$;

create function public.send_support_message(p_body text, p_context jsonb default '{}')
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
  v_now timestamptz;
  v_day_start timestamptz;
  v_message uuid;
begin
  if p_body is null or char_length(p_body) not between 1 and 1000 or btrim(p_body) = '' then
    raise exception 'Destek mesajı 1–1000 karakter olmalı.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_context) is distinct from 'object' then
    raise exception 'Destek bağlamı geçersiz.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(173731, hashtext(v_user::text));
  v_now := clock_timestamp();
  v_day_start := date_trunc('day', v_now, 'UTC');
  if (select count(*) from public.support_messages m
      where m.user_id = v_user and m.created_at >= v_day_start
        and m.created_at < v_day_start + interval '24 hours') >= 10 then
    raise exception 'Günlük destek mesajı sınırına ulaştınız.' using errcode = '54000';
  end if;
  insert into public.support_messages(user_id, body, context, created_at)
  values (v_user, p_body, p_context, v_now) returning id into v_message;
  return v_message;
end;
$$;

create view public.adoption_funnel with (security_invoker = true) as
with merchant_shops as (
  select b.id, b.owner_id, b.created_at
  from public.businesses b join public.profiles p on p.id = b.owner_id
  where p.role = 'merchant' and not b.is_synthetic
), milestones as (
  select p.created_at as reached_at, 'new_user' as kind
  from public.profiles p
  union all
  select min(se.created_at), 'first_search'
  from public.search_events se where not se.is_synthetic group by se.user_id
  union all
  select min(f.created_at), 'first_feedback'
  from public.user_feedback f where not f.is_synthetic group by f.user_id
  union all
  select min(b.created_at), 'shop_opened' from merchant_shops b group by b.owner_id
  union all
  select min(i.created_at), 'first_product'
  from public.business_inventory i join merchant_shops b on b.id = i.business_id
  join public.product_registry p on p.id = i.product_id
  where not i.is_synthetic and not p.is_synthetic group by b.owner_id
  union all
  select min(pr.responded_at), 'first_request_answer'
  from public.product_requests pr join merchant_shops b on b.id = pr.business_id
  where pr.responded_at is not null and not pr.is_synthetic group by b.owner_id
)
select (m.reached_at at time zone 'UTC')::date as day,
  count(*) filter (where m.kind = 'new_user') as new_users,
  count(*) filter (where m.kind = 'first_search') as first_searches,
  count(*) filter (where m.kind = 'first_feedback') as first_feedbacks,
  count(*) filter (where m.kind = 'shop_opened') as shops_opened,
  count(*) filter (where m.kind = 'first_product') as first_products,
  count(*) filter (where m.kind = 'first_request_answer') as first_request_answers
from milestones m
group by (m.reached_at at time zone 'UTC')::date;

revoke all on public.adoption_funnel from public, anon, authenticated;

revoke execute on function
  public.get_my_asked_requests(), public.get_my_progress(),
  public.log_app_event(text, jsonb), public.send_support_message(text, jsonb)
from public, anon, authenticated;

grant execute on function
  public.get_my_asked_requests(), public.get_my_progress(),
  public.log_app_event(text, jsonb), public.send_support_message(text, jsonb)
to authenticated;
