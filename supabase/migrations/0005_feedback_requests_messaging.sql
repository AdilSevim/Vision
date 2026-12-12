create table public.user_feedback (
  id uuid primary key default gen_random_uuid(),
  search_result_id uuid not null unique references public.search_results(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  found smallint not null check (found in (0, 1)),
  reason public.feedback_reason,
  note text,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  check (reason is null or found = 0)
);
create index user_feedback_user_idx on public.user_feedback(user_id);

create table public.product_requests (
  id uuid primary key default gen_random_uuid(),
  search_event_id uuid not null references public.search_events(id) on delete cascade,
  business_id uuid not null references public.businesses(id),
  product_id uuid references public.product_registry(id),
  query_text text not null,
  request_key text generated always as (coalesce(product_id::text, lower(btrim(query_text)))) stored,
  status public.request_status not null default 'pending',
  responded_at timestamptz,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now()
);
create index product_requests_event_idx on public.product_requests(search_event_id);
create index product_requests_product_idx on public.product_requests(product_id);
create index product_requests_dedupe_idx on public.product_requests(business_id, request_key, created_at desc);
create index product_requests_business_status_idx on public.product_requests(business_id, status, created_at desc);

create table public.unfulfilled_demand (
  id uuid primary key default gen_random_uuid(),
  search_event_id uuid not null unique references public.search_events(id) on delete cascade,
  category_id uuid references public.product_categories(id),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now()
);
create index unfulfilled_demand_category_idx on public.unfulfilled_demand(category_id);

-- Internal aggregate. The API never exposes individual search locations.
create view public.regional_demand with (security_invoker = true) as
select (s.created_at at time zone 'Europe/Istanbul')::date as demand_day,
       s.approx_geo, s.identified_product_id as product_id, d.category_id,
       s.is_synthetic, count(*) as total_searches, count(d.id) as unfulfilled_searches
from public.search_events s
left join public.unfulfilled_demand d on d.search_event_id = s.id
group by 1, 2, 3, 4, 5;

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  business_id uuid not null references public.businesses(id),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, business_id)
);
create index conversations_business_idx on public.conversations(business_id);
create trigger conversations_set_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('text', 'voice', 'image')),
  body text,
  audio_path text,
  image_path text,
  transcript text,
  extracted jsonb check (extracted is null or jsonb_typeof(extracted) = 'object'),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  check ((kind = 'text' and nullif(btrim(body), '') is not null)
      or (kind = 'voice' and audio_path is not null)
      or (kind = 'image' and image_path is not null))
);
create index messages_conversation_idx on public.messages(conversation_id, created_at);
create index messages_sender_idx on public.messages(sender_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  payload jsonb not null default '{}',
  read_at timestamptz,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);
