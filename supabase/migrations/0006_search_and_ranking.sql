create table public.ranking_weights (
  version int primary key check (version > 0),
  weights jsonb not null check (
    jsonb_typeof(weights) = 'object'
    and weights ?& array['match', 'status', 'distance', 'freshness', 'reliability']
    and jsonb_typeof(weights->'match') = 'number' and (weights->>'match')::numeric >= 0
    and jsonb_typeof(weights->'status') = 'number' and (weights->>'status')::numeric >= 0
    and jsonb_typeof(weights->'distance') = 'number' and (weights->>'distance')::numeric >= 0
    and jsonb_typeof(weights->'freshness') = 'number' and (weights->>'freshness')::numeric >= 0
    and jsonb_typeof(weights->'reliability') = 'number' and (weights->>'reliability')::numeric >= 0
  ),
  active boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index ranking_weights_one_active_idx on public.ranking_weights(active) where active;
insert into public.ranking_weights(version, weights, active)
values (1, '{"match":40,"status":25,"distance":15,"freshness":15,"reliability":5}', true);

create table public.recommendation_history (
  search_result_id uuid primary key references public.search_results(id) on delete cascade,
  weights_version int not null references public.ranking_weights(version),
  rank int not null check (rank > 0),
  components jsonb not null,
  is_synthetic boolean not null default false,
  created_at timestamptz not null default now()
);
create index recommendation_history_weights_idx on public.recommendation_history(weights_version);

create function vision_private.open_at(p_hours jsonb, p_at timestamptz)
returns boolean
language sql stable
set search_path = ''
as $$
  with local_time as (
    select p_at at time zone 'Europe/Istanbul' as ts
  ),
  days as (
    select ts::time as current_time_of_day,
      p_hours -> (extract(isodow from ts)::int)::text as today,
      p_hours -> (extract(isodow from ts - interval '1 day')::int)::text as yesterday
    from local_time
  ),
  ranges as (
    select d.current_time_of_day,
      entry.is_today,
      entry.period->>'open' as opens,
      entry.period->>'close' as closes
    from days d
    cross join lateral (
      select true as is_today, x.value as period
      from jsonb_array_elements(case when jsonb_typeof(d.today) = 'array' then d.today else '[]' end) x
      union all
      select false, x.value
      from jsonb_array_elements(case when jsonb_typeof(d.yesterday) = 'array' then d.yesterday else '[]' end) x
    ) entry
  )
  select case
    when exists (
      select 1 from ranges r
      where r.opens ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        and r.closes ~ '^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$'
        and case
          when r.is_today and r.opens < r.closes then
            left(r.current_time_of_day::text, 5) >= r.opens
              and left(r.current_time_of_day::text, 5) < r.closes
          when r.is_today and r.opens > r.closes then left(r.current_time_of_day::text, 5) >= r.opens
          when not r.is_today and r.opens > r.closes then left(r.current_time_of_day::text, 5) < r.closes
          else false
        end
    ) then true
    when jsonb_typeof(d.today) = 'array' then false
    else null
  end
  from days d;
$$;

create function public.search_local_products(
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
    select p.id, p.canonical_name, p.category_id, p.is_synthetic, max(h.relevance)::numeric as relevance
    from product_hits h join public.product_registry p on p.id = h.id
    group by p.id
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
      i.last_verified_at, i.price, i.currency, i.is_synthetic or m.is_synthetic as synthetic,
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
      extensions.st_distance(l.geo, v_location) as meters,
      case when f.closed_count >= 2 then null else vision_private.open_at(b.opening_hours, v_now) end as open_now,
      f.found_count, f.wrong_shop_count, f.wrong_product_count, f.closed_count,
      replies.dont_sell_count, replies.reply_rate
    from candidates c
    join public.businesses b on b.id = c.business_id
    left join public.business_locations l on l.business_id = b.id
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
      greatest(0, least(1, s.relevance + least(s.found_count, 3) * 0.03
        - least(s.wrong_shop_count + s.dont_sell_count, 4) * 0.12
        - least(s.wrong_product_count, 4) * 0.10)) as match_score,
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
      row_number() over (order by s.total_score desc, s.business_id, s.product_id)::int as position
    from scored s order by s.total_score desc, s.business_id, s.product_id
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
    ), s.demo from shown s join logged l on l.id = s.result_id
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
      case when s.meters is not null then round(s.meters)::bigint::text || ' m' end
    ),
    v_event, s.result_id, s.phone,
    extensions.st_y(s.geo::extensions.geometry), extensions.st_x(s.geo::extensions.geometry), s.demo
  from shown s order by s.position;
end;
$$;
