-- C13 (Claude, while Codex is out of credit): a real shop's answer must not read as "Demo verisi".
-- 0007 marked a request synthetic when the matched catalog row was seed data; every catalog row
-- is seed data in the pilot, so a real merchant's "Var" turned into a demo badge in search and
-- hid "Telefonla ara" / "Var mı? Sor". Two functions, one rule each; grants are unchanged
-- (create or replace keeps them):
--   request_availability: demo only when the shop is demo.
--   search_local_products: a stock row is demo only when the inventory row (or shop/location) is,
--   not when its product name comes from the seed catalog.

create or replace function public.request_availability(p_search_event_id uuid, p_business_id uuid)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
  v_search public.search_events%rowtype;
  v_business public.businesses%rowtype;
  v_result public.search_results%rowtype;
  v_product uuid;
  v_request public.product_requests%rowtype;
  v_key text;
  v_synthetic boolean;
  v_now timestamptz;
begin
  select * into v_search from public.search_events se
  where se.id = p_search_event_id and se.user_id = v_user;
  if not found then
    raise exception 'Arama bulunamadı.' using errcode = '42501';
  end if;
  -- One shop lock covers the 24-hour lookup and insert, even across users.
  select * into v_business from public.businesses b where b.id = p_business_id for no key update;
  if not found or not v_business.accepts_requests or v_business.owner_id is null then
    raise exception 'Bu dükkân talep almıyor.' using errcode = '22023';
  end if;
  v_now := clock_timestamp();
  select * into v_result from public.search_results sr
  where sr.search_event_id = v_search.id and sr.business_id = v_business.id
  order by sr.rank limit 1;
  v_product := coalesce(v_search.identified_product_id, v_result.product_id);
  v_key := coalesce(v_product::text, lower(btrim(v_search.query_text)));
  -- A request is demo data only when the shop is. Seed catalog rows, and search events that
  -- merely showed demo shops next to real ones, no longer make a real shop's answer demo data.
  v_synthetic := v_business.is_synthetic;

  select * into v_request from public.product_requests pr
  where pr.business_id = v_business.id
    and (pr.request_key = v_key or ((pr.product_id is null or v_product is null)
      and lower(pr.query_text) = lower(v_search.query_text)))
    and pr.created_at > v_now - interval '24 hours'
  order by pr.created_at desc limit 1;
  if found then
    if v_request.search_event_id = v_search.id then
      return v_request.id;
    end if;
    raise exception 'Bu ürün için son 24 saatte talep gönderildi.' using errcode = '23505';
  end if;

  insert into public.product_requests(
    search_event_id, business_id, product_id, query_text, is_synthetic, created_at, expires_at
  ) values (
    v_search.id, v_business.id, v_product, v_search.query_text,
    v_synthetic, v_now, v_now + interval '24 hours'
  ) returning * into v_request;
  insert into public.notifications(user_id, kind, payload, is_synthetic)
  values (v_business.owner_id, 'product_request',
    jsonb_build_object('request_id', v_request.id), v_request.is_synthetic);
  return v_request.id;
end;
$$;

create or replace function public.search_local_products(
  query_text text,
  user_lat double precision default null,
  user_lng double precision default null,
  max_results int default 20
) returns table (
  business_id uuid,
  business_name text,
  product_id uuid,
  product_name text,
  availability_status public.availability_status,
  last_verified_at timestamptz,
  price numeric,
  currency text,
  distance_m double precision,
  is_open boolean,
  reason text,
  search_event_id uuid,
  search_result_id uuid,
  business_phone text,
  business_lat double precision,
  business_lng double precision,
  is_synthetic boolean
)
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
  v_text text := btrim(regexp_replace(query_text, '[[:space:]]+', ' ', 'g'));
  v_query text := lower(v_text);
  v_terms tsquery := plainto_tsquery('pg_catalog.simple', v_query);
  v_model_tokens text[];
  v_now timestamptz := now();
  v_location extensions.geography(Point, 4326);
  v_approx extensions.geography(Point, 4326);
  v_event uuid;
  v_weights public.ranking_weights%rowtype;
begin
  perform pg_catalog.set_config('pg_trgm.word_similarity_threshold', '0.5', true);
  if v_query is null or char_length(v_query) not between 1 and 200 or numnode(v_terms) = 0 then
    raise exception '1–200 karakterlik bir ürün adı girin.' using errcode = '22023';
  end if;
  v_model_tokens := array(
    select distinct replace(t.token, '-', '')
    from regexp_split_to_table(v_query, '[^[:alnum:]-]+') t(token)
    where t.token ~ '[0-9]'
  );
  if (user_lat is null) <> (user_lng is null)
    or (user_lat is not null and (user_lat not between -90 and 90 or user_lng not between -180 and 180)) then
    raise exception 'Konum bilgisi geçersiz.' using errcode = '22023';
  end if;
  if user_lat is not null then
    v_location := extensions.st_setsrid(extensions.st_makepoint(user_lng, user_lat), 4326)::extensions.geography;
    -- The raw point is transient. Use a degree grid with ~1 km north/south spacing.
    v_approx := extensions.st_snaptogrid(v_location::extensions.geometry, 0.009)::extensions.geography;
  end if;
  select * into strict v_weights from public.ranking_weights w where w.active;
  insert into public.search_events(user_id, query_text, approx_geo)
  values (v_user, v_text, v_approx) returning id into v_event;

  return query
  with recursive product_hits as (
    select p.id,
      greatest(
        case when lower(p.canonical_name) = v_query then 1 else 0 end,
        case when to_tsvector('pg_catalog.simple',
          p.canonical_name || ' ' || coalesce(p.brand, '') || ' ' || coalesce(p.model, '')) @@ v_terms
          then 0.86 else 0 end,
        extensions.word_similarity(v_query, lower(p.canonical_name)) * 0.92,
        extensions.word_similarity(v_query, lower(coalesce(p.brand, '') || ' ' || coalesce(p.model, ''))) * 0.90
      ) as relevance
    from public.product_registry p
    where lower(p.canonical_name) operator(extensions.%>) v_query
       or lower(coalesce(p.brand, '') || ' ' || coalesce(p.model, '')) operator(extensions.%>) v_query
       or to_tsvector('pg_catalog.simple',
            p.canonical_name || ' ' || coalesce(p.brand, '') || ' ' || coalesce(p.model, '')) @@ v_terms
    union all
    select a.product_id,
      greatest(
        case when lower(a.alias) = v_query then 1
             when to_tsvector('pg_catalog.simple', a.alias) @@ v_terms then 0.86 else 0 end,
        extensions.word_similarity(v_query, lower(a.alias)) * 0.92
      )
    from public.product_aliases a
    where lower(a.alias) operator(extensions.%>) v_query
       or to_tsvector('pg_catalog.simple', a.alias) @@ v_terms
  ),
  matches as materialized (
    select p.id, p.canonical_name, p.brand, p.model, p.category_id, p.is_synthetic, max(h.relevance)::numeric as relevance
    from product_hits h join public.product_registry p on p.id = h.id
    group by p.id
  ),
  model_matches as materialized (
    select m.id, not exists (
      select 1 from unnest(v_model_tokens) t(token)
      where strpos(product_text.normalized, t.token) = 0
    ) as model_token_match
    from matches m
    cross join lateral (
      -- Keep fields and aliases separated so they cannot form a new code at their boundaries.
      select regexp_replace(lower(concat_ws('|', m.canonical_name, m.brand, m.model, (
        select string_agg(a.alias, '|') from public.product_aliases a where a.product_id = m.id
      ))), '[-[:space:]]+', '', 'g') as normalized
    ) product_text
    where cardinality(v_model_tokens) > 0
  ),
  best_product as (
    select m.* from matches m where m.relevance >= 0.70
    order by m.relevance desc, m.is_synthetic, m.id limit 1
  ),
  target_category as (
    select coalesce(
      (select bp.category_id from best_product bp),
      (select c.id from public.product_categories c
       where lower(c.name_tr) operator(extensions.%>) v_query or lower(c.slug) = v_query
       order by greatest(extensions.word_similarity(v_query, lower(c.name_tr)),
                         extensions.word_similarity(v_query, lower(c.slug))) desc, c.id limit 1)
    ) as id
  ),
  related_categories(id) as (
    select tc.id from target_category tc where tc.id is not null
    union
    select c.id from public.product_categories c join related_categories rc on rc.id = c.parent_id
  ),
  inventory_matches as materialized (
    select i.business_id, m.id as product_id, m.canonical_name as product_name,
      case when i.availability_status = 'verified_current' and
                (i.last_verified_at is null or i.last_verified_at < v_now - interval '7 days')
        then 'stale'::public.availability_status else i.availability_status end as status,
      i.last_verified_at, i.price, i.currency, i.is_synthetic as synthetic, -- 0014: shop's own stock row decides, not the catalog name
      m.relevance * (0.75 + 0.25 * i.confidence) as relevance, m.relevance = 1 as exact_match, i.source
    from matches m join public.business_inventory i on i.product_id = m.id
  ),
  demand_gap as (
    -- Only a strong product match and a current stock confirmation satisfy demand.
    select not exists (
      select 1 from inventory_matches im where im.status = 'verified_current' and im.relevance >= 0.70
        and (im.exact_match or not exists (select 1 from best_product bp where bp.relevance = 1))
    ) as is_unfulfilled
  ),
  candidates as (
    select * from inventory_matches
    union all
    select bc.business_id, bp.id, coalesce(bp.canonical_name, v_text),
      'ai_likely'::public.availability_status, null, null, null,
      bool_or(bc.is_synthetic or coalesce(bp.is_synthetic, false)), 0.55, false, 'ai'::public.availability_source
    from public.business_categories bc
    join related_categories rc on rc.id = bc.category_id
    cross join demand_gap dg
    left join best_product bp on true
    where dg.is_unfulfilled
      and not exists (select 1 from inventory_matches im where im.business_id = bc.business_id)
    group by bc.business_id, bp.id, bp.canonical_name
  ),
  signals as (
    select c.*, b.name, b.phone, l.geo, b.is_synthetic or c.synthetic or coalesce(l.is_synthetic, false) as demo,
      case when cardinality(v_model_tokens) > 0 then coalesce(mm.model_token_match, false) end as model_token_match,
      extensions.st_distance(l.geo, v_location) as meters,
      case when f.closed_count >= 2 then null else vision_private.open_at(b.opening_hours, v_now) end as open_now,
      f.found_count, f.wrong_shop_count, f.wrong_product_count, f.closed_count,
      replies.dont_sell_count, replies.reply_rate
    from candidates c
    join public.businesses b on b.id = c.business_id
    left join public.business_locations l on l.business_id = b.id
    left join model_matches mm on mm.id = c.product_id
    cross join lateral (
      select count(distinct uf.user_id) filter (where uf.found = 1 and fit.same_product) as found_count,
        count(distinct uf.user_id) filter (where uf.reason = 'not_sold_here' and fit.same_product) as wrong_shop_count,
        count(distinct uf.user_id) filter (where uf.reason = 'different_product' and fit.same_product) as wrong_product_count,
        count(distinct uf.user_id) filter (where uf.reason = 'closed' and uf.created_at >= v_now - interval '30 days') as closed_count
      from public.search_results sr
      join public.user_feedback uf on uf.search_result_id = sr.id
      join public.search_events se on se.id = sr.search_event_id
      cross join lateral (
        select (sr.product_id = c.product_id or
          ((sr.product_id is null or c.product_id is null) and lower(se.query_text) = v_query)) as same_product
      ) fit
      where sr.business_id = c.business_id
    ) f
    cross join lateral (
      select count(*) filter (where pr.status = 'dont_sell'
        and (pr.request_key = coalesce(c.product_id::text, v_query) or (pr.product_id is null and lower(pr.query_text) = v_query))) as dont_sell_count,
        coalesce(avg((pr.status in ('yes', 'not_now', 'dont_sell', 'later'))::int)
          filter (where pr.status <> 'pending' or pr.expires_at <= v_now), 0.5) as reply_rate
      from public.product_requests pr
      where pr.business_id = c.business_id and pr.created_at >= v_now - interval '30 days'
    ) replies
    where c.status <> 'ai_likely' or (f.wrong_shop_count < 2 and replies.dont_sell_count = 0)
  ),
  components as (
    select s.*,
      case s.model_token_match
        when true then least(1, base.match_score + 0.25)
        when false then base.match_score * 0.4
        else base.match_score
      end as match_score,
      case s.status when 'verified_current' then 1 when 'customer_reported' then 0.78
        when 'catalog_listed' then 0.54 when 'ai_likely' then 0.34
        when 'stale' then 0.18 else 0 end as status_score,
      coalesce(1 / (1 + s.meters / 1000), 0)::numeric as distance_score,
      case when s.status in ('verified_current', 'customer_reported', 'stale') and s.last_verified_at is not null then
        power(0.5, greatest(0, extract(epoch from v_now - s.last_verified_at) / 604800)) else 0 end as freshness_score,
      least(1, greatest(0, 0.50 + least(s.found_count, 3) * 0.05 + (s.reply_rate - 0.5) * 0.4
        + case when s.open_now then 0.15 when s.open_now = false then -0.10 else 0 end
        - least(s.closed_count, 3) * 0.08)) as reliability_score
    from signals s
    cross join lateral (
      select greatest(0, least(1, s.relevance + least(s.found_count, 3) * 0.03
        - least(s.wrong_shop_count + s.dont_sell_count, 4) * 0.12
        - least(s.wrong_product_count, 4) * 0.10)) as match_score
    ) base
  ),
  scored as (
    select c.*,
      c.match_score * (v_weights.weights->>'match')::numeric +
      c.status_score * (v_weights.weights->>'status')::numeric +
      c.distance_score * (v_weights.weights->>'distance')::numeric +
      c.freshness_score * (v_weights.weights->>'freshness')::numeric +
      c.reliability_score * (v_weights.weights->>'reliability')::numeric as total_score
    from components c
  ),
  shown as materialized (
    select s.*, gen_random_uuid() as result_id,
      row_number() over (
        order by s.model_token_match desc nulls last, s.total_score desc, s.business_id, s.product_id
      )::int as position
    from scored s
    order by s.model_token_match desc nulls last, s.total_score desc, s.business_id, s.product_id
    limit greatest(1, least(coalesce(max_results, 20), 100))
  ),
  logged as (
    insert into public.search_results (
      id, search_event_id, business_id, product_id, business_name, product_name, rank, score,
      availability_status_shown, is_synthetic
    )
    select s.result_id, v_event, s.business_id, s.product_id, s.name, s.product_name, s.position,
      s.total_score, s.status, s.demo from shown s
    returning id
  ),
  history as (
    insert into public.recommendation_history(search_result_id, weights_version, rank, components, is_synthetic)
    select s.result_id, v_weights.version, s.position, jsonb_build_object(
      'match', s.match_score, 'status', s.status_score, 'distance', s.distance_score,
      'freshness', s.freshness_score, 'reliability', s.reliability_score,
      'positive_feedback', s.found_count, 'reply_rate', s.reply_rate, 'open', s.open_now
    ) || case when s.model_token_match is not null
      then jsonb_build_object('model_token_match', s.model_token_match) else '{}'::jsonb end,
    s.demo from shown s join logged l on l.id = s.result_id
  ),
  event_updated as (
    update public.search_events se
    set result_count = (select count(*) from logged),
        identified_product_id = (select bp.id from best_product bp),
        is_synthetic = coalesce((select bool_or(s.demo) from shown s), false)
          or coalesce((select bp.is_synthetic from best_product bp), false)
          or exists (select 1 from target_category tc join public.product_categories pc on pc.id = tc.id
                     where pc.is_synthetic)
    where se.id = v_event
    returning se.is_synthetic
  ),
  demand_logged as (
    insert into public.unfulfilled_demand(search_event_id, category_id, is_synthetic)
    select v_event, tc.id, eu.is_synthetic
    from target_category tc cross join demand_gap dg cross join event_updated eu
    where dg.is_unfulfilled
  )
  select s.business_id, s.name, s.product_id, s.product_name, s.status, s.last_verified_at,
    s.price, s.currency, s.meters, s.open_now,
    concat_ws(' · ',
      case s.status
        when 'verified_current' then
          case when s.source in ('merchant', 'request_reply') then 'Esnaf doğruladı' else 'Stok doğrulandı' end
        when 'customer_reported' then 'Müşteri bulduğunu bildirdi'
        when 'catalog_listed' then 'Katalogda kayıtlı'
        when 'ai_likely' then 'Stok doğrulanmadı.'
        when 'stale' then 'Yeniden doğrulanmalı'
        when 'unavailable' then 'Stok yok bildirildi'
      end,
      case when s.last_verified_at is not null and s.status in ('verified_current', 'customer_reported', 'stale')
        then to_char(s.last_verified_at at time zone 'Europe/Istanbul', 'DD.MM.YYYY') end,
      case when s.meters is not null then round(s.meters)::bigint::text || ' m' end,
      case when s.model_token_match then 'Model kodu eşleşti' end
    ),
    v_event, s.result_id, s.phone,
    extensions.st_y(s.geo::extensions.geometry), extensions.st_x(s.geo::extensions.geometry), s.demo
  from shown s order by s.position;
end;
$$;
