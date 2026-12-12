-- A result may start as a category-only suggestion. Human confirmation can
-- attach its observation to a draft identity for the original query.
create function vision_private.ensure_query_product(
  p_query text, p_source public.availability_source, p_synthetic boolean
) returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_product uuid;
begin
  perform pg_advisory_xact_lock(173729, 1);
  select p.id into v_product from public.product_registry p
  where lower(p.canonical_name) = lower(p_query) and p.is_synthetic = p_synthetic
  order by (p.status = 'confirmed') desc, p.id limit 1;
  if not found then
    insert into public.product_registry(canonical_name, identity_confidence, status, source, is_synthetic)
    values (p_query, 0.50, 'draft', p_source, p_synthetic) returning id into v_product;
  end if;
  return v_product;
end;
$$;

create function public.record_result_interaction(p_search_result_id uuid, p_kind text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
  v_now timestamptz := clock_timestamp();
begin
  if p_kind is null or p_kind not in ('click', 'directions', 'contact') then
    raise exception 'Etkileşim türü geçersiz.' using errcode = '22023';
  end if;
  update public.search_results sr
  set clicked_at = case when p_kind = 'click' then v_now else sr.clicked_at end,
      directions_at = case when p_kind = 'directions' then v_now else sr.directions_at end,
      contacted_at = case when p_kind = 'contact' then v_now else sr.contacted_at end
  from public.search_events se
  where sr.id = p_search_result_id and se.id = sr.search_event_id and se.user_id = v_user;
  if not found then
    raise exception 'Arama sonucu bulunamadı.' using errcode = '42501';
  end if;
end;
$$;

create function public.submit_visit_feedback(
  p_search_result_id uuid, p_found smallint, p_reason text default null
) returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
  v_result public.search_results%rowtype;
  v_product uuid;
  v_query text;
begin
  if p_found is null or p_found not in (0, 1)
    or (p_reason is not null and (p_found <> 0 or p_reason not in
      ('out_of_stock', 'not_sold_here', 'different_product', 'closed', 'other'))) then
    raise exception 'Geri bildirim geçersiz.' using errcode = '22023';
  end if;
  select sr.* into v_result
  from public.search_results sr join public.search_events se on se.id = sr.search_event_id
  where sr.id = p_search_result_id and se.user_id = v_user;
  if not found then
    raise exception 'Arama sonucu bulunamadı.' using errcode = '42501';
  end if;
  insert into public.user_feedback(search_result_id, user_id, found, reason, is_synthetic)
  values (v_result.id, v_user, p_found, p_reason::public.feedback_reason, v_result.is_synthetic)
  on conflict (search_result_id) do nothing;
  if not found then
    raise exception 'Bu sonuç için geri bildirim zaten verildi.' using errcode = '23505';
  end if;

  if p_found = 1 or p_reason = 'out_of_stock' then
    v_product := v_result.product_id;
    if v_product is null then
      select se.query_text into strict v_query from public.search_events se where se.id = v_result.search_event_id;
      v_product := vision_private.ensure_query_product(v_query, 'customer_feedback', v_result.is_synthetic);
    end if;
    insert into public.availability_events(
      business_id, product_id, status, source, actor_id, search_result_id, is_synthetic
    )
    values (v_result.business_id, v_product,
            case when p_found = 1 then 'customer_reported' else 'unavailable' end::public.availability_status,
            'customer_feedback', v_user, v_result.id, v_result.is_synthetic);
  end if;
end;
$$;

create function public.get_my_feedback_prompts()
returns table (
  search_result_id uuid, business_name text, product_name text, interacted_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user();
begin
  return query
  select sr.id, sr.business_name, sr.product_name, greatest(sr.directions_at, sr.contacted_at) as interacted_at
  from public.search_events se join public.search_results sr on sr.search_event_id = se.id
  where se.user_id = v_user
    and greatest(sr.directions_at, sr.contacted_at) >= now() - interval '3 days'
    and not exists (select 1 from public.user_feedback uf where uf.search_result_id = sr.id)
  order by greatest(sr.directions_at, sr.contacted_at) desc, sr.id;
end;
$$;

create function public.request_availability(p_search_event_id uuid, p_business_id uuid)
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
  v_synthetic := v_business.is_synthetic or coalesce(v_result.is_synthetic, false) or exists (
    select 1 from public.product_registry p where p.id = v_product and p.is_synthetic
  );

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

create function public.respond_to_product_request(p_request_id uuid, p_answer text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user(true);
  v_request public.product_requests%rowtype;
  v_requester uuid;
  v_product uuid;
  v_now timestamptz;
begin
  if p_answer is null or p_answer not in ('yes', 'not_now', 'dont_sell', 'later') then
    raise exception 'Talep yanıtı geçersiz.' using errcode = '22023';
  end if;
  select pr.* into v_request
  from public.product_requests pr join public.businesses b on b.id = pr.business_id
  where pr.id = p_request_id and b.owner_id = v_user
  for update of pr;
  if not found then
    raise exception 'Talep bulunamadı.' using errcode = '42501';
  end if;
  if v_request.status::text = p_answer then
    return;
  end if;
  v_now := clock_timestamp();
  if v_request.status <> 'pending' or v_request.expires_at <= v_now then
    raise exception 'Bu talep artık yanıtlanamaz.' using errcode = '22023';
  end if;

  update public.product_requests pr set status = p_answer::public.request_status, responded_at = v_now
  where pr.id = v_request.id;
  if p_answer in ('yes', 'not_now') then
    v_product := v_request.product_id;
    if v_product is null then
      v_product := vision_private.ensure_query_product(v_request.query_text, 'request_reply', v_request.is_synthetic);
    end if;
    insert into public.availability_events(business_id, product_id, status, source, actor_id, is_synthetic)
    values (v_request.business_id, v_product,
      case when p_answer = 'yes' then 'verified_current' else 'unavailable' end::public.availability_status,
      'request_reply', v_user, v_request.is_synthetic);
  end if;
  select se.user_id into strict v_requester from public.search_events se where se.id = v_request.search_event_id;
  insert into public.notifications(user_id, kind, payload, is_synthetic)
  values (v_requester, 'product_request_reply',
    jsonb_build_object('request_id', v_request.id, 'answer', p_answer), v_request.is_synthetic);
end;
$$;

create function public.get_my_requests()
returns table (request_id uuid, query_text text, product_name text, created_at timestamptz, status text)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_user uuid := vision_private.require_user(true);
begin
  return query
  select pr.id, pr.query_text, p.canonical_name, pr.created_at, pr.status::text
  from public.product_requests pr join public.businesses b on b.id = pr.business_id
  left join public.product_registry p on p.id = pr.product_id
  where b.owner_id = v_user and pr.status = 'pending' and pr.expires_at > now()
  order by pr.created_at desc, pr.id;
end;
$$;
