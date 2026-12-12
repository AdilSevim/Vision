create schema if not exists vision;
revoke all on schema vision from public;

create table vision.users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  password_hash text,
  role text not null check (role in ('customer', 'merchant')),
  demo boolean not null,
  created_at timestamptz not null default now(),
  unique (email, demo)
);

create table vision.sessions (
  token_hash text primary key,
  user_id uuid not null references vision.users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create index sessions_expiry on vision.sessions (expires_at);

create table vision.merchant_profiles (
  user_id uuid primary key references vision.users on delete cascade,
  created_at timestamptz not null default now()
);

create table vision.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references vision.merchant_profiles(user_id),
  demo boolean not null,
  name text not null,
  category text not null,
  specialties text,
  hours text,
  phone text,
  image text,
  allows_requests boolean not null default false,
  source text not null default 'merchant',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index businesses_dataset on vision.businesses (demo, id);

create table vision.business_locations (
  business_id uuid primary key references vision.businesses on delete cascade,
  address text not null,
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  check ((lat is null) = (lng is null)),
  updated_at timestamptz not null default now()
);
create index business_locations_coordinates on vision.business_locations (lat, lng) where lat is not null;

create table vision.business_categories (
  business_id uuid not null references vision.businesses on delete cascade,
  category text not null,
  primary key (business_id, category)
);

create table vision.product_categories (
  slug text primary key,
  name text not null
);

create table vision.product_registry (
  id uuid primary key default gen_random_uuid(),
  demo boolean not null,
  canonical_key text not null,
  name text not null,
  category_slug text references vision.product_categories,
  brand text,
  model text,
  barcode text,
  technical text,
  search_text text not null,
  source text not null default 'merchant',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (demo, canonical_key),
  unique (demo, barcode)
);
create index product_registry_dataset on vision.product_registry (demo, category_slug);

create table vision.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references vision.product_registry on delete cascade,
  name text not null,
  attributes jsonb not null default '{}',
  unique (product_id, name)
);
create table vision.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references vision.product_registry on delete cascade,
  source_business_id uuid references vision.businesses on delete cascade,
  uri text not null,
  created_at timestamptz not null default now(),
  unique (product_id, source_business_id)
);
create table vision.product_embeddings (
  product_id uuid not null references vision.product_registry on delete cascade,
  model text not null,
  modality text not null check (modality in ('text', 'image')),
  embedding real[] not null,
  created_at timestamptz not null default now(),
  primary key (product_id, model, modality)
);
create table vision.product_aliases (
  product_id uuid not null references vision.product_registry on delete cascade,
  alias text not null,
  primary key (product_id, alias)
);
create table vision.product_relationships (
  product_id uuid not null references vision.product_registry on delete cascade,
  related_product_id uuid not null references vision.product_registry on delete cascade,
  relationship text not null,
  evidence text,
  primary key (product_id, related_product_id, relationship),
  check (product_id <> related_product_id)
);

create table vision.business_inventory (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references vision.businesses on delete cascade,
  product_id uuid not null references vision.product_registry on delete cascade,
  price numeric(12, 2) check (price >= 0),
  quantity integer check (quantity >= 0),
  confidence real check (confidence between 0 and 1),
  listed boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, product_id)
);
create index business_inventory_product on vision.business_inventory (product_id, business_id);
create table vision.availability_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references vision.businesses on delete cascade,
  product_id uuid not null references vision.product_registry on delete cascade,
  actor_id uuid references vision.users on delete set null,
  source text not null check (source in ('merchant', 'customer', 'inventory_source', 'demo')),
  available boolean not null,
  reason text,
  observed_at timestamptz not null default now()
);
create index availability_events_lookup on vision.availability_events (business_id, product_id, observed_at desc);
create table vision.merchant_verifications (
  event_id uuid primary key references vision.availability_events on delete cascade,
  merchant_id uuid not null references vision.merchant_profiles(user_id),
  created_at timestamptz not null default now()
);

create table vision.search_events (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references vision.users on delete cascade,
  demo boolean not null,
  query text not null,
  normalized_query text not null,
  product_id uuid references vision.product_registry on delete set null,
  product_details jsonb not null,
  region_lat numeric(4, 2),
  region_lng numeric(5, 2),
  confirmed_count integer not null default 0,
  created_at timestamptz not null default now()
);
create index search_events_customer on vision.search_events (customer_id, created_at desc);
create index search_events_demand on vision.search_events (demo, normalized_query, created_at desc);
create table vision.search_results (
  id uuid primary key default gen_random_uuid(),
  search_id uuid not null references vision.search_events on delete cascade,
  business_id uuid not null references vision.businesses on delete cascade,
  product_id uuid references vision.product_registry on delete set null,
  position integer not null check (position > 0),
  score real not null,
  availability text not null check (availability in ('verified', 'customer_reported', 'catalog', 'likely', 'stale', 'unavailable')),
  reason text not null,
  created_at timestamptz not null default now(),
  unique (search_id, business_id),
  unique (search_id, position)
);
create index search_results_business on vision.search_results (business_id);
create table vision.recommendation_history (
  result_id uuid primary key references vision.search_results on delete cascade,
  algorithm text not null,
  features jsonb not null
);
create table vision.search_interactions (
  result_id uuid not null references vision.search_results on delete cascade,
  action text not null check (action in ('select', 'directions', 'contact')),
  created_at timestamptz not null default now(),
  primary key (result_id, action)
);
create table vision.user_feedback (
  result_id uuid primary key references vision.search_results on delete cascade,
  customer_id uuid not null references vision.users on delete cascade,
  business_id uuid not null references vision.businesses on delete cascade,
  product_id uuid references vision.product_registry on delete set null,
  found boolean not null,
  reason text check (reason in ('out_of_stock', 'not_sold', 'wrong_product', 'closed', 'other')),
  created_at timestamptz not null default now(),
  check (not found or reason is null)
);
create index user_feedback_lookup on vision.user_feedback (business_id, product_id, created_at desc);
create table vision.product_requests (
  id uuid primary key default gen_random_uuid(),
  search_id uuid not null references vision.search_events on delete cascade,
  business_id uuid not null references vision.businesses on delete cascade,
  answer text check (answer in ('available', 'unavailable', 'not_sold', 'later')),
  answered_at timestamptz,
  created_at timestamptz not null default now(),
  unique (search_id, business_id)
);
create index product_requests_inbox on vision.product_requests (business_id, created_at desc);
create table vision.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references vision.users on delete cascade,
  request_id uuid references vision.product_requests on delete cascade,
  type text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, request_id, type)
);
create index notifications_inbox on vision.notifications (user_id, created_at desc);

create table vision.conversations (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references vision.search_results on delete cascade,
  customer_id uuid not null references vision.users on delete cascade,
  business_id uuid not null references vision.businesses on delete cascade,
  product_name text not null,
  demo boolean not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, business_id, product_name)
);
create index conversations_business on vision.conversations (business_id, updated_at desc);
create table vision.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references vision.conversations on delete cascade,
  sender_id uuid not null references vision.users on delete cascade,
  text text,
  image text,
  audio text,
  created_at timestamptz not null default now(),
  check (text is not null or image is not null or audio is not null)
);
create index messages_conversation on vision.messages (conversation_id, created_at desc);

create view vision.regional_demand with (security_invoker = true) as
select demo, region_lat, region_lng, date_trunc('day', created_at) as day,
       normalized_query, min(query) as query, count(*) as searches
from vision.search_events group by 1, 2, 3, 4, 5;
create view vision.unfulfilled_demand with (security_invoker = true) as
select s.id, s.demo, s.normalized_query, s.query, s.region_lat, s.region_lng, s.created_at
from vision.search_events s
where s.confirmed_count = 0
  and not exists (select 1 from vision.search_results r join vision.user_feedback f on f.result_id = r.id
                  where r.search_id = s.id and f.found)
  and not exists (select 1 from vision.product_requests r where r.search_id = s.id and r.answer = 'available');

do $$
declare
  table_name text;
begin
  for table_name in select tablename from pg_tables where schemaname = 'vision'
  loop
    execute format('alter table vision.%I enable row level security', table_name);
  end loop;
end;
$$;

-- Hosted Supabase enables these extensions via the dashboard when needed. Keep the
-- core migration portable to local PostgreSQL without extension binaries.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'vector') then
    create extension if not exists vector with schema extensions;
  end if;
  if exists (select 1 from pg_available_extensions where name = 'postgis') then
    create extension if not exists postgis with schema extensions;
  end if;
end;
$$;
