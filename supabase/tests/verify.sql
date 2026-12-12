-- Run against a disposable Supabase database after loading seed.sql.
-- psql -X -v ON_ERROR_STOP=1 -f supabase/tests/verify.sql
begin;

do $$
begin
  if (select count(*) from public.businesses where is_synthetic) < 10
     or (select count(*) from public.product_registry where is_synthetic) < 40
     or (select count(distinct availability_status) from public.business_inventory where is_synthetic) <> 6
     or (select count(*) from public.business_inventory
         where product_id = '61000000-0000-4000-8000-000000000001' and is_synthetic) < 4 then
    raise exception 'OSTİM seed eksik.';
  end if;
  if has_function_privilege('anon', 'public.search_local_products(text,double precision,double precision,integer)', 'EXECUTE')
     or has_table_privilege('authenticated', 'public.availability_events', 'INSERT')
     or has_table_privilege('authenticated', 'public.search_results', 'UPDATE')
     or has_table_privilege('authenticated', 'public.recommendation_history', 'INSERT') then
    raise exception 'Anonim RPC veya doğrudan tablo yazma izni açık.';
  end if;
end;
$$;

-- These auth fixtures exist only inside this transaction. 0001 creates profiles.
insert into auth.users(id, email, raw_user_meta_data) values
  ('63000000-0000-4000-8000-000000000001', 'vision-c1-customer@example.invalid', '{"role":"customer"}'),
  ('63000000-0000-4000-8000-000000000002', 'vision-c1-merchant@example.invalid', '{"role":"merchant"}'),
  ('63000000-0000-4000-8000-000000000003', 'vision-c1-sender@example.invalid', '{"role":"merchant"}');

-- Refresh the verified observations used by the ranking tests.
insert into public.availability_events(business_id, product_id, status, source, is_synthetic)
values ('60000000-0000-4000-8000-000000000001', '61000000-0000-4000-8000-000000000001',
        'verified_current', 'import', true),
       ('60000000-0000-4000-8000-000000000006', '61000000-0000-4000-8000-000000000012',
        'verified_current', 'import', true);

-- Exercise a model token that exists only in a hyphenated alias.
insert into public.product_aliases(product_id, alias, is_synthetic)
values ('61000000-0000-4000-8000-000000000008', 'X-71 rulman', true);

set local role authenticated;
select set_config('request.jwt.claim.sub', '63000000-0000-4000-8000-000000000001', true);

do $$
declare
  v_top record;
  v_other record;
  v_missing_code record;
  v_generic record;
  v_case record;
  v_first record;
begin
  select r.* into strict v_top
  from public.search_local_products('6204 rulman', max_results => 1) r;
  if v_top.product_name not like '%6204%'
    or v_top.availability_status <> 'catalog_listed'
    or v_top.reason not like '%Model kodu eşleşti%' then
    raise exception '6204 rulman aramasında ilk sırada eşleşen katalog ürünü olmalı: %', v_top.product_name;
  end if;
  raise notice '6204 rulman ilk sonuç: % | %', v_top.product_name, v_top.reason;

  select r.* into strict v_other
  from public.search_local_products('6204 rulman') r
  where r.business_id = '60000000-0000-4000-8000-000000000001'
    and r.product_id = '61000000-0000-4000-8000-000000000001';
  if v_other.availability_status <> 'verified_current'
    or v_other.reason not like '%Stok doğrulandı%'
    or v_other.reason like '%Model kodu%' then
    raise exception 'Eşleşmeyen 608ZZ sonucunun gerekçesinde stok doğrulaması gösterilmeli.';
  end if;

  select r.* into strict v_missing_code
  from public.search_local_products('6204 X72 rulman') r
  where r.business_id = v_top.business_id and r.product_id = v_top.product_id;
  if not exists (
    select 1 from public.search_local_products('6204 X71 rulman') r
    where r.product_id = v_top.product_id and r.reason like '%Model kodu eşleşti%'
  ) or v_missing_code.reason like '%Model kodu%' then
    raise exception 'Alternatif addaki tire yok sayılmalı ve tüm model kodları eşleşmeli.';
  end if;

  for v_case in
    select * from (values ('M8 cıvata', 'M8'), ('cat6 kablo', 'Cat6')) cases(query, code)
  loop
    select r.* into strict v_first
    from public.search_local_products(v_case.query, max_results => 1) r;
    if v_first.product_name not ilike '%' || v_case.code || '%'
      or v_first.reason not like '%Model kodu eşleşti%' then
      raise exception '% aramasında ilk sonuç % modelini içermeli. Gelen ürün: %',
        v_case.query, v_case.code, v_first.product_name;
    end if;
    raise notice '% ilk sonuç: %', v_case.query, v_first.product_name;
  end loop;

  select r.* into strict v_generic
  from public.search_local_products('rulman') with ordinality r where r.ordinality = 1;
  if v_generic.product_id is distinct from v_other.product_id
    or v_generic.business_id is distinct from v_other.business_id
    or v_generic.reason like '%Model kodu%' then
    raise exception 'Model kodu içermeyen rulman aramasının ilk sonucu ve gerekçesi değişti.';
  end if;
  perform set_config('vision_verify.model_match_result_id', v_top.search_result_id::text, true);
  perform set_config('vision_verify.model_mismatch_result_id', v_other.search_result_id::text, true);
  perform set_config('vision_verify.model_missing_code_result_id', v_missing_code.search_result_id::text, true);
  perform set_config('vision_verify.generic_search_event_id', v_generic.search_event_id::text, true);
end;
$$;

reset role;
do $$
begin
  if not exists (
    select 1 from public.recommendation_history h
    where h.search_result_id = current_setting('vision_verify.model_match_result_id')::uuid
      and h.rank = 1
      and h.components @> '{"model_token_match":true,"match":1}'
  ) or not exists (
    select 1 from public.recommendation_history h
    where h.search_result_id = current_setting('vision_verify.model_mismatch_result_id')::uuid
      and h.components @> '{"model_token_match":false}'
      and (h.components->>'match')::numeric between 0 and 0.4
  ) or not exists (
    select 1 from public.recommendation_history h
    where h.search_result_id = current_setting('vision_verify.model_missing_code_result_id')::uuid
      and h.components @> '{"model_token_match":false}'
  ) then
    raise exception 'Model kodu düzeltmesi sıralama geçmişinde eksik.';
  end if;
  if (select count(*) from public.search_results sr
      where sr.search_event_id = current_setting('vision_verify.generic_search_event_id')::uuid) <> 15
    or exists (
      select 1 from public.search_results sr
      left join public.recommendation_history h on h.search_result_id = sr.id
      left join public.business_inventory i on i.business_id = sr.business_id and i.product_id = sr.product_id
      where sr.search_event_id = current_setting('vision_verify.generic_search_event_id')::uuid
        and (h.search_result_id is null or i.product_id is null or h.components ? 'model_token_match'
          or (h.components->>'match')::numeric is distinct from 0.92 * (0.75 + 0.25 * i.confidence))
    ) then
    raise exception 'Model kodu içermeyen rulman aramasının sonuç sayısı veya eşleşme puanları değişti.';
  end if;
  raise notice 'C4 ve C4b doğrulandı. Model kodları, sonuç gerekçeleri ve genel rulman araması kontrol edildi.';
end;
$$;
set local role authenticated;

do $$
declare
  v_before record;
  v_after record;
  v_before_rank int;
  v_after_rank int;
  v_event uuid;
  v_customer uuid := auth.uid();
begin
  select r.* into strict v_before
  from public.search_local_products('608ZZ rulman', 39.97112, 32.74522) r
  where r.business_id = '60000000-0000-4000-8000-000000000001'
    and r.product_id = '61000000-0000-4000-8000-000000000001';
  select sr.rank into strict v_before_rank from public.search_results sr where sr.id = v_before.search_result_id;
  if v_before_rank <> 1 or v_before.availability_status <> 'verified_current'
    or not v_before.is_synthetic or v_before.distance_m is null then
    raise exception 'İlk aramada güncel sentetik sonuç ilk sırada olmalı.';
  end if;
  if not exists (
    select 1 from public.search_events se
    where se.id = v_before.search_event_id and se.user_id = v_customer and se.result_count > 0
      and extensions.st_distance(se.approx_geo,
        extensions.st_setsrid(extensions.st_makepoint(32.74522, 39.97112), 4326)::extensions.geography)
        between 1 and 1000
  ) then
    raise exception 'Arama olayı veya yaklaşık konum eksik.';
  end if;
  raise notice 'İlk arama: % | sıra % | %', v_before.business_name, v_before_rank, v_before.availability_status;

  perform public.record_result_interaction(v_before.search_result_id, 'directions');
  if not exists (select 1 from public.get_my_feedback_prompts() p where p.search_result_id = v_before.search_result_id) then
    raise exception 'Yol tarifi sonrası geri bildirim istemi görünmeli.';
  end if;

  perform set_config('request.jwt.claim.sub', '63000000-0000-4000-8000-000000000003', true);
  if exists (select 1 from public.search_events se where se.id = v_before.search_event_id) then
    raise exception 'RLS başka hesaba aramayı gösterdi.';
  end if;
  begin
    perform public.submit_visit_feedback(v_before.search_result_id, 0::smallint, 'out_of_stock');
    raise exception 'Başka hesap geri bildirim verebildi.';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub', v_customer::text, true);

  perform public.submit_visit_feedback(v_before.search_result_id, 0::smallint, 'out_of_stock');
  begin
    perform public.submit_visit_feedback(v_before.search_result_id, 1::smallint);
    raise exception 'Aynı sonuç ikinci kez geri bildirim aldı.';
  exception when unique_violation then null;
  end;
  if exists (select 1 from public.get_my_feedback_prompts() p where p.search_result_id = v_before.search_result_id) then
    raise exception 'Yanıtlanan geri bildirim istemi kaldırılmalı.';
  end if;

  select r.* into strict v_after
  from public.search_local_products('608ZZ rulman', 39.97112, 32.74522) r
  where r.business_id = v_before.business_id and r.product_id = v_before.product_id;
  select sr.rank into strict v_after_rank from public.search_results sr where sr.id = v_after.search_result_id;
  raise notice 'İkinci arama: % | sıra % | %', v_after.business_name, v_after_rank, v_after.availability_status;
  if v_after_rank <= v_before_rank or v_after.availability_status <> 'unavailable' then
    raise exception 'Olumsuz geri bildirimden sonra dükkânın sırası düşmeli.';
  end if;
  select se.id into strict v_event from public.search_events se where se.id = v_after.search_event_id;
  perform set_config('vision_verify.search_event_id', v_event::text, true);
  perform set_config('vision_verify.feedback_result_id', v_before.search_result_id::text, true);
end;
$$;

select set_config('request.jwt.claim.sub', '63000000-0000-4000-8000-000000000002', true);
do $$
declare
  v_business uuid;
begin
  v_business := public.upsert_my_business('Test Dükkânı', null, 'OSTİM', 39.973, 32.749, array['rulman']);
  if not exists (select 1 from public.get_my_business() b where b.business_id = v_business and b.accepts_requests) then
    raise exception 'Esnaf kendi dükkânını okuyamadı.';
  end if;
  if public.add_inventory_from_scan('[{"name":"Test 987Q rulman","model":"987Q","brand":"C1","category_slug":"rulman","barcode":"VISION-TEST-987Q","price":42,"quantity":3,"confidence":0.75}]') <> 1 then
    raise exception 'Onaylanan tarama ürünü eklenmedi.';
  end if;
  if public.add_inventory_from_scan('[{"name":"Test 987Q rulman","barcode":"VISION-TEST-987Q","price":43,"quantity":4,"confidence":0.75}]') <> 1
    or (select count(*) from public.business_inventory i where i.business_id = v_business) <> 1 then
    raise exception 'Barkod eşleştirmesi aynı envanteri güncellemedi.';
  end if;
  perform set_config('vision_verify.business_id', v_business::text, true);
end;
$$;

select set_config('request.jwt.claim.sub', '63000000-0000-4000-8000-000000000001', true);
do $$
declare
  v_event uuid;
  v_request uuid;
  v_business uuid := current_setting('vision_verify.business_id')::uuid;
begin
  select r.search_event_id into strict v_event
  from public.search_local_products('Test 987Q rulman') r where r.business_id = v_business;
  perform set_config('request.jwt.claim.sub', '63000000-0000-4000-8000-000000000003', true);
  begin
    perform public.request_availability(v_event, v_business);
    raise exception 'Başka hesabın aramasından talep açıldı.';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub', '63000000-0000-4000-8000-000000000001', true);
  v_request := public.request_availability(v_event, v_business);
  if v_request is null or v_request is distinct from public.request_availability(v_event, v_business) then
    raise exception 'Müşteri talebi açılamadı veya talep tekrarı yeni kayıt oluşturdu.';
  end if;
  raise notice 'Müşteri talebi açıldı: %', v_request;
  perform set_config('request.jwt.claim.sub', '63000000-0000-4000-8000-000000000003', true);
  begin
    perform public.respond_to_product_request(v_request, 'yes');
    raise exception 'Başka dükkânın talebi yanıtlandı.';
  exception when insufficient_privilege then null;
  end;
  perform set_config('vision_verify.request_id', v_request::text, true);
end;
$$;

select set_config('request.jwt.claim.sub', '63000000-0000-4000-8000-000000000002', true);
do $$
declare
  v_request uuid := current_setting('vision_verify.request_id')::uuid;
begin
  if not exists (select 1 from public.get_my_requests() r where r.request_id = v_request)
     or not exists (select 1 from public.notifications n where n.kind = 'product_request' and n.payload->>'request_id' = v_request::text) then
    raise exception 'Talep veya esnaf bildirimi eksik.';
  end if;
  perform public.respond_to_product_request(v_request, 'not_now');
  perform public.respond_to_product_request(v_request, 'not_now');
  if not exists (select 1 from public.get_my_business_value() v where v.requests_received = 1) then
    raise exception 'Esnaf değer göstergesi talebi saymadı.';
  end if;
end;
$$;

select set_config('request.jwt.claim.sub', '63000000-0000-4000-8000-000000000001', true);
do $$
begin
  if (select count(*) from public.notifications n where n.kind = 'product_request_reply'
      and n.payload->>'request_id' = current_setting('vision_verify.request_id')) <> 1 then
    raise exception 'Talep sahibinin tek bir cevap bildirimi olmalı.';
  end if;
end;
$$;

reset role;
do $$
begin
  if not exists (
    select 1 from public.availability_events ev
    where ev.search_result_id = current_setting('vision_verify.feedback_result_id')::uuid
      and ev.status = 'unavailable' and ev.source = 'customer_feedback' and ev.is_synthetic
  ) then
    raise exception 'Geri bildirim stok geçmişine eklenmedi.';
  end if;
  if not exists (
    select 1 from public.unfulfilled_demand d
    where d.search_event_id = current_setting('vision_verify.search_event_id')::uuid and d.is_synthetic
  ) or not exists (
    select 1 from public.recommendation_history h join public.search_results sr on sr.id = h.search_result_id
    where sr.search_event_id = current_setting('vision_verify.search_event_id')::uuid
      and h.rank = sr.rank and h.weights_version = 1 and h.components ? 'match'
  ) then
    raise exception 'Karşılanmayan talep veya sıralama geçmişi eksik.';
  end if;
  if not exists (
    select 1 from public.business_inventory i join public.product_registry p on p.id = i.product_id
    where i.business_id = current_setting('vision_verify.business_id')::uuid
      and i.availability_status = 'unavailable' and i.source = 'request_reply'
      and p.barcode = 'VISION-TEST-987Q' and p.status = 'draft' and not i.is_synthetic
  ) then
    raise exception 'Talep yanıtı stok özetini güncellemedi.';
  end if;
  raise notice 'C1 doğrulandı: sıralama, RLS, envanter, talepler ve bildirimler.';
end;
$$;
rollback;
