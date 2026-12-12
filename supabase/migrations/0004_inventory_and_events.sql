create table public.search_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  query_text text not null,
  query_kind text not null default 'text' check (query_kind in ('text', 'image', 'voice')),
  identified_product_id uuid references public.product_registry(id),
  approx_geo extensions.geography(Point, 4326),
  result_count int not null default 0 check (result_count >= 0),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now()
);
create index search_events_user_idx on public.search_events(user_id, created_at desc);
create index search_events_product_idx on public.search_events(identified_product_id);

create table public.search_results (
  id uuid primary key default gen_random_uuid(),
  search_event_id uuid not null references public.search_events(id) on delete cascade,
  business_id uuid not null references public.businesses(id),
  product_id uuid references public.product_registry(id),
  business_name text not null,
  product_name text not null,
  rank int not null check (rank > 0),
  score numeric not null,
  availability_status_shown public.availability_status not null,
  clicked_at timestamptz,
  directions_at timestamptz,
  contacted_at timestamptz,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  unique (search_event_id, rank)
);
create index search_results_business_idx on public.search_results(business_id, created_at desc);
create index search_results_product_idx on public.search_results(product_id);

create table public.availability_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id),
  product_id uuid not null references public.product_registry(id),
  status public.availability_status not null,
  source public.availability_source not null,
  actor_id uuid references public.profiles(id) on delete set null,
  search_result_id uuid references public.search_results(id) on delete set null,
  price numeric check (price >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  quantity numeric check (quantity >= 0),
  confidence numeric(3,2) not null default 1 check (confidence between 0 and 1),
  observed_at timestamptz not null default clock_timestamp(),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  check (status <> 'verified_current' or source in ('merchant', 'request_reply', 'import')),
  check (status <> 'customer_reported' or source in ('customer_feedback', 'import')),
  check (source <> 'ai' or status = 'ai_likely')
);
create index availability_events_business_product_idx
  on public.availability_events(business_id, product_id, observed_at desc);
create index availability_events_product_idx on public.availability_events(product_id);
create index availability_events_actor_idx on public.availability_events(actor_id);
create index availability_events_result_idx on public.availability_events(search_result_id);

create table public.business_inventory (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id),
  product_id uuid not null references public.product_registry(id),
  availability_status public.availability_status not null,
  source public.availability_source not null,
  price numeric check (price >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  quantity numeric check (quantity >= 0),
  last_verified_at timestamptz,
  last_observed_at timestamptz not null,
  last_event_id uuid not null references public.availability_events(id),
  confidence numeric(3,2) not null check (confidence between 0 and 1),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, product_id)
);
create index business_inventory_product_idx on public.business_inventory(product_id, business_id);
create trigger business_inventory_set_updated_at before update on public.business_inventory
  for each row execute function public.set_updated_at();

-- An older observation never supersedes a newer cache entry. The upsert also
-- serializes concurrent observations for the same business and product.
create function vision_private.apply_availability_event()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.business_inventory as inventory (
    business_id, product_id, availability_status, source, price, currency, quantity,
    last_verified_at, last_observed_at, last_event_id, confidence, is_synthetic
  ) values (
    new.business_id, new.product_id, new.status, new.source, new.price, new.currency,
    case when new.status = 'unavailable' then 0 else new.quantity end,
    case when new.status in ('verified_current', 'customer_reported') then new.observed_at end,
    new.observed_at, new.id, new.confidence, new.is_synthetic
  )
  on conflict (business_id, product_id) do update set
    availability_status = excluded.availability_status,
    source = excluded.source,
    price = coalesce(excluded.price, inventory.price),
    currency = coalesce(excluded.currency, inventory.currency),
    quantity = excluded.quantity,
    last_verified_at = coalesce(excluded.last_verified_at, inventory.last_verified_at),
    last_observed_at = excluded.last_observed_at,
    last_event_id = excluded.last_event_id,
    confidence = excluded.confidence,
    is_synthetic = excluded.is_synthetic or inventory.is_synthetic
  where (excluded.last_observed_at, excluded.last_event_id)
      > (inventory.last_observed_at, inventory.last_event_id);
  return new;
end;
$$;
create trigger availability_events_cache after insert on public.availability_events
  for each row execute function vision_private.apply_availability_event();

create table public.merchant_verifications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id),
  merchant_id uuid references public.profiles(id) on delete set null,
  details jsonb not null default '{}',
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now()
);
create index merchant_verifications_business_idx on public.merchant_verifications(business_id);
create index merchant_verifications_merchant_idx on public.merchant_verifications(merchant_id);
