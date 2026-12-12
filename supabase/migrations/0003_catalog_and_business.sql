create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references public.profiles(id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text,
  phone text,
  whatsapp text,
  opening_hours jsonb check (opening_hours is null or jsonb_typeof(opening_hours) = 'object'),
  accepts_requests boolean not null default true,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'verified')),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger businesses_set_updated_at before update on public.businesses
  for each row execute function public.set_updated_at();

create table public.business_locations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses(id),
  address_text text,
  geo extensions.geography(Point, 4326) not null,
  district text,
  city text,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index business_locations_geo_idx on public.business_locations using gist (geo);
create trigger business_locations_set_updated_at before update on public.business_locations
  for each row execute function public.set_updated_at();

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.product_categories(id),
  slug text not null unique,
  name_tr text not null,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now()
);
create index product_categories_parent_idx on public.product_categories(parent_id);
create index product_categories_terms_idx on public.product_categories
  using gin (lower(name_tr) extensions.gin_trgm_ops);

create table public.business_categories (
  business_id uuid not null references public.businesses(id),
  category_id uuid not null references public.product_categories(id),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (business_id, category_id)
);
create index business_categories_category_idx on public.business_categories(category_id, business_id);

create table public.product_registry (
  id uuid primary key default gen_random_uuid(),
  canonical_name text not null check (char_length(btrim(canonical_name)) between 1 and 200),
  brand text,
  model text,
  category_id uuid references public.product_categories(id),
  specs jsonb not null default '{}' check (jsonb_typeof(specs) = 'object'),
  barcode text unique,
  identity_confidence numeric(3,2) not null check (identity_confidence between 0 and 1),
  status text not null check (status in ('draft', 'confirmed')),
  source public.availability_source not null,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index product_registry_category_idx on public.product_registry(category_id);
create index product_registry_brand_model_idx
  on public.product_registry(lower(brand), lower(model)) where brand is not null and model is not null;
create index product_registry_name_idx on public.product_registry
  using gin (lower(canonical_name) extensions.gin_trgm_ops);
create index product_registry_brand_model_terms_idx on public.product_registry
  using gin ((lower(coalesce(brand, '') || ' ' || coalesce(model, ''))) extensions.gin_trgm_ops);
create index product_registry_fts_idx on public.product_registry using gin (
  to_tsvector('pg_catalog.simple', canonical_name || ' ' || coalesce(brand, '') || ' ' || coalesce(model, ''))
);
create trigger product_registry_set_updated_at before update on public.product_registry
  for each row execute function public.set_updated_at();

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.product_registry(id),
  name text not null,
  specs jsonb not null default '{}' check (jsonb_typeof(specs) = 'object'),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, name)
);

create table public.product_aliases (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.product_registry(id),
  alias text not null check (btrim(alias) <> ''),
  locale text not null default 'tr',
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, alias, locale)
);
create index product_aliases_trgm_idx on public.product_aliases using gin (lower(alias) extensions.gin_trgm_ops);
create index product_aliases_fts_idx on public.product_aliases using gin (to_tsvector('pg_catalog.simple', alias));

create table public.product_relationships (
  product_id uuid not null references public.product_registry(id),
  related_product_id uuid not null references public.product_registry(id),
  kind text not null check (kind in ('equivalent_of', 'compatible_with', 'alternative_to')),
  source public.availability_source not null,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (product_id, related_product_id, kind),
  check (product_id <> related_product_id)
);
create index product_relationships_related_idx on public.product_relationships(related_product_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.product_registry(id),
  uploaded_by uuid references public.profiles(id) on delete set null,
  business_id uuid not null references public.businesses(id),
  storage_path text not null unique check (split_part(storage_path, '/', 1) = business_id::text),
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images(product_id);
create index product_images_business_idx on public.product_images(business_id);
create index product_images_uploader_idx on public.product_images(uploaded_by);

create table public.product_embeddings (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.product_registry(id),
  kind text not null check (kind in ('text', 'image')),
  embedding extensions.vector(1536) not null,
  model text not null,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, kind, model)
);
create index product_embeddings_cosine_idx on public.product_embeddings
  using hnsw (embedding extensions.vector_cosine_ops);
