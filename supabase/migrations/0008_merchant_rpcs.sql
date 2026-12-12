-- Starter taxonomy is usable even when the optional demo is not loaded.
insert into public.product_categories(slug, name_tr) values
  ('rulman', 'Rulman'),
  ('baglanti-elemanlari', 'Bağlantı elemanları'),
  ('kablo', 'Kablo'),
  ('hirdavat', 'Hırdavat');

create function public.upsert_my_business(
  p_name text, p_phone text, p_address_text text,
  p_lat double precision, p_lng double precision,
  p_category_slugs text[] default '{}', p_opening_hours jsonb default null,
  p_accepts_requests boolean default true
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user(true);
  v_business uuid;
  v_name text := nullif(btrim(p_name), '');
  v_phone text := nullif(btrim(p_phone), '');
  v_address text := nullif(btrim(p_address_text), '');
begin
  if v_name is null or char_length(v_name) > 120 or char_length(v_phone) > 60 or char_length(v_address) > 500 then
    raise exception 'Dükkân adı, telefon veya adres geçersiz.' using errcode = '22023';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Dükkân konumu geçersiz.' using errcode = '22023';
  end if;
  if p_accepts_requests is null then
    raise exception 'Talep tercihi belirtilmeli.' using errcode = '22023';
  end if;
  if p_opening_hours is not null then
    if jsonb_typeof(p_opening_hours) <> 'object' then
      raise exception 'Çalışma saatleri günlere göre belirtilmeli.' using errcode = '22023';
    end if;
    if exists (
      select 1 from jsonb_each(p_opening_hours) d where d.key !~ '^[1-7]$' or jsonb_typeof(d.value) <> 'array'
    ) then
      raise exception 'Çalışma saatleri günlere göre belirtilmeli.' using errcode = '22023';
    end if;
    if exists (
      select 1 from jsonb_each(p_opening_hours) d cross join lateral jsonb_array_elements(d.value) slot
      where coalesce(slot.value->>'open', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        or coalesce(slot.value->>'close', '') !~ '^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$'
        or slot.value->>'open' = slot.value->>'close'
    ) then
      raise exception 'Açılış ve kapanış saatleri geçersiz.' using errcode = '22023';
    end if;
  end if;
  if exists (
    select 1 from unnest(p_category_slugs) as x(slug)
    where not exists (select 1 from public.product_categories c where c.slug = x.slug)
  ) then
    raise exception 'Dükkân kategorilerinden biri bulunamadı.' using errcode = '22023';
  end if;

  insert into public.businesses(owner_id, name, phone, opening_hours, accepts_requests)
  values (v_user, v_name, v_phone, p_opening_hours, p_accepts_requests)
  on conflict (owner_id) do update set name = excluded.name, phone = excluded.phone,
    opening_hours = excluded.opening_hours, accepts_requests = excluded.accepts_requests
  returning id into v_business;

  insert into public.business_locations(business_id, address_text, geo)
  values (v_business, v_address, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography)
  on conflict (business_id) do update set address_text = excluded.address_text, geo = excluded.geo;

  delete from public.business_categories bc where bc.business_id = v_business and not exists (
    select 1 from public.product_categories c where c.id = bc.category_id and c.slug = any(p_category_slugs)
  );
  insert into public.business_categories(business_id, category_id, is_synthetic)
  select v_business, c.id, c.is_synthetic from public.product_categories c where c.slug = any(p_category_slugs)
  on conflict (business_id, category_id) do nothing;
  return v_business;
end;
$$;

create function public.get_my_business()
returns table (
  business_id uuid, name text, phone text, address_text text,
  lat double precision, lng double precision, accepts_requests boolean
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user(true);
begin
  return query
  select b.id, b.name, b.phone, l.address_text, extensions.st_y(l.geo::extensions.geometry),
    extensions.st_x(l.geo::extensions.geometry), b.accepts_requests
  from public.businesses b left join public.business_locations l on l.business_id = b.id
  where b.owner_id = v_user;
end;
$$;

create function public.add_inventory_from_scan(p_items jsonb)
returns int
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user(true);
  v_business public.businesses%rowtype;
  v_item jsonb;
  v_name text;
  v_brand text;
  v_model text;
  v_barcode text;
  v_category_slug text;
  v_category uuid;
  v_product uuid;
  v_specs jsonb;
  v_confidence numeric;
  v_price numeric;
  v_quantity numeric;
  v_products uuid[] := '{}';
begin
  perform pg_catalog.set_config('pg_trgm.similarity_threshold', '0.80', true);
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Ürünler liste olarak gönderilmeli.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'Bir defada en fazla 50 ürün eklenebilir.' using errcode = '22023';
  end if;
  select b.* into v_business from public.businesses b where b.owner_id = v_user for no key update;
  if not found then
    raise exception 'Önce dükkânınızı oluşturun.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) = 0 then
    return 0;
  end if;

  -- Prevent two merchants from creating the same catalog identity concurrently.
  perform pg_advisory_xact_lock(173729, 1);
  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item) <> 'object' or jsonb_typeof(v_item->'name') is distinct from 'string'
      or exists (
        select 1 from jsonb_each(case when jsonb_typeof(v_item) = 'object' then v_item else '{}' end) f
        where (f.key in ('brand', 'model', 'barcode', 'category_slug') and jsonb_typeof(f.value) not in ('string', 'null'))
          or (f.key in ('price', 'quantity', 'confidence') and jsonb_typeof(f.value) not in ('number', 'null'))
          or (f.key = 'specs' and jsonb_typeof(f.value) not in ('object', 'null'))
      ) then
      raise exception 'Onaylanan ürünün alanları geçersiz.' using errcode = '22023';
    end if;
    v_name := nullif(btrim(regexp_replace(v_item->>'name', '[[:space:]]+', ' ', 'g')), '');
    v_brand := nullif(btrim(v_item->>'brand'), '');
    v_model := nullif(btrim(v_item->>'model'), '');
    v_barcode := nullif(btrim(v_item->>'barcode'), '');
    v_category_slug := nullif(btrim(v_item->>'category_slug'), '');
    v_specs := coalesce(nullif(v_item->'specs', 'null'::jsonb), '{}'::jsonb);
    v_confidence := coalesce((v_item->>'confidence')::numeric, 0);
    v_price := (v_item->>'price')::numeric;
    v_quantity := (v_item->>'quantity')::numeric;
    if v_name is null or char_length(v_name) > 200
      or char_length(v_brand) > 120 or char_length(v_model) > 120 or char_length(v_barcode) > 64
      or v_confidence not between 0 and 1 or v_price < 0 or v_quantity <= 0 then
      raise exception 'Ürün adı, fiyat, stok veya güven puanı geçersiz.' using errcode = '22023';
    end if;
    select c.id into v_category from public.product_categories c where c.slug = v_category_slug;
    if v_category_slug is not null and v_category is null then
      raise exception 'Ürün kategorisi bulunamadı.' using errcode = '22023';
    end if;

    select p.id into v_product from public.product_registry p
    where p.barcode = v_barcode;
    if v_product is not null and not v_business.is_synthetic and exists (
      select 1 from public.product_registry p where p.id = v_product and p.is_synthetic
    ) then
      raise exception 'Bu barkod sentetik katalog verisinde kayıtlı.' using errcode = '22023';
    end if;
    if v_product is null and v_brand is not null and v_model is not null then
      select p.id into v_product from public.product_registry p
      where lower(p.brand) = lower(v_brand) and lower(p.model) = lower(v_model)
        and (v_barcode is null or p.barcode is null)
        and (v_business.is_synthetic or not p.is_synthetic)
      order by p.is_synthetic, (p.status = 'confirmed') desc, p.id limit 1;
    end if;
    if v_product is null then
      select p.id into v_product from public.product_registry p
      where lower(p.canonical_name) operator(extensions.%) lower(v_name)
        and (v_barcode is null or p.barcode is null)
        and (v_business.is_synthetic or not p.is_synthetic)
        and (v_category is null or p.category_id is null or p.category_id = v_category)
        and (v_brand is null or p.brand is null or lower(p.brand) = lower(v_brand))
        and (v_model is null or p.model is null or lower(p.model) = lower(v_model))
      order by extensions.similarity(lower(p.canonical_name), lower(v_name)) desc,
        p.is_synthetic, (p.status = 'confirmed') desc, p.id limit 1;
    end if;
    if v_product is null then
      insert into public.product_registry(
        canonical_name, brand, model, category_id, specs, barcode, identity_confidence, status, source, is_synthetic
      ) values (
        v_name, v_brand, v_model, v_category, v_specs, v_barcode, trunc(v_confidence, 2),
        case when v_confidence >= 0.8 then 'confirmed' else 'draft' end, 'merchant', v_business.is_synthetic
      ) returning id into v_product;
    elsif v_barcode is not null then
      update public.product_registry p set barcode = v_barcode where p.id = v_product and p.barcode is null;
    end if;

    insert into public.availability_events (
      business_id, product_id, status, source, actor_id, price, currency, quantity, is_synthetic
    ) values (
      v_business.id, v_product, 'verified_current', 'merchant', v_user, v_price,
      case when v_price is not null then 'TRY' end, v_quantity, v_business.is_synthetic
    );
    if v_product <> all(v_products) then
      v_products := array_append(v_products, v_product);
    end if;
  end loop;
  return cardinality(v_products);
end;
$$;

create function public.get_my_business_value(p_days int default 14)
returns table (
  searches_matched int, directions int, contacts int, found_yes int, requests_received int
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user(true);
  v_business uuid;
  v_since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 14), 365)));
begin
  select b.id into v_business from public.businesses b where b.owner_id = v_user;
  return query
  select
    count(distinct sr.search_event_id) filter (where sr.created_at >= v_since)::int,
    count(*) filter (where sr.directions_at >= v_since)::int,
    count(*) filter (where sr.contacted_at >= v_since)::int,
    count(*) filter (where uf.found = 1 and uf.created_at >= v_since)::int,
    (select count(*)::int from public.product_requests pr
     where pr.business_id = v_business and not pr.is_synthetic and pr.created_at >= v_since)
  from public.search_results sr left join public.user_feedback uf on uf.search_result_id = sr.id
  where sr.business_id = v_business and not sr.is_synthetic;
end;
$$;
