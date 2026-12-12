-- Supabase projects can grant API roles privileges on new public objects by default.
-- Revoke those grants on Vision objects, then grant the intended API surface.
do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'businesses', 'business_locations', 'business_categories', 'product_categories',
    'product_registry', 'product_variants', 'product_aliases', 'product_relationships',
    'product_images', 'product_embeddings', 'business_inventory', 'availability_events',
    'merchant_verifications', 'search_events', 'search_results', 'recommendation_history',
    'ranking_weights', 'user_feedback', 'product_requests', 'unfulfilled_demand',
    'conversations', 'messages', 'notifications'
  ] loop
    execute format('alter table public.%I enable row level security', v_table);
    execute format('revoke all on public.%I from public, anon, authenticated', v_table);
  end loop;
end;
$$;

revoke all on public.regional_demand from public, anon, authenticated;
revoke execute on all functions in schema vision_private from public, anon, authenticated;

-- Only RLS policies need to test ownership. Keep the owner UUID out of catalog reads.
create function vision_private.owns_business(p_business_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.businesses b join public.profiles p on p.id = b.owner_id
    where b.id = p_business_id and b.owner_id = (select auth.uid()) and p.role = 'merchant'
  );
$$;
revoke execute on function vision_private.owns_business(uuid) from public, anon, authenticated;
grant usage on schema vision_private to authenticated;
grant execute on function vision_private.owns_business(uuid) to authenticated;

grant select (id, name, description, phone, whatsapp, opening_hours, accepts_requests,
              verification_status, is_synthetic, created_at, updated_at)
  on public.businesses to authenticated;
grant select on public.business_locations, public.business_categories, public.product_categories,
  public.product_registry, public.product_variants, public.product_aliases, public.product_relationships,
  public.product_images, public.business_inventory to authenticated;

create policy businesses_read on public.businesses for select to authenticated using (true);
create policy business_locations_read on public.business_locations for select to authenticated using (true);
create policy business_categories_read on public.business_categories for select to authenticated using (true);
create policy product_categories_read on public.product_categories for select to authenticated using (true);
create policy product_registry_read on public.product_registry for select to authenticated using (true);
create policy product_variants_read on public.product_variants for select to authenticated using (true);
create policy product_aliases_read on public.product_aliases for select to authenticated using (true);
create policy product_relationships_read on public.product_relationships for select to authenticated using (true);
create policy product_images_read on public.product_images for select to authenticated using (true);
create policy inventory_read on public.business_inventory for select to authenticated using (true);

grant select on public.search_events, public.search_results, public.user_feedback, public.product_requests,
  public.conversations, public.messages, public.notifications, public.merchant_verifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy search_events_own on public.search_events for select to authenticated
  using (user_id = (select auth.uid()));
create policy search_results_own on public.search_results for select to authenticated
  using (exists (
    select 1 from public.search_events se where se.id = search_event_id and se.user_id = (select auth.uid())
  ));
create policy feedback_own on public.user_feedback for select to authenticated
  using (user_id = (select auth.uid()));
create policy product_requests_participants on public.product_requests for select to authenticated
  using (vision_private.owns_business(business_id) or exists (
    select 1 from public.search_events se where se.id = search_event_id and se.user_id = (select auth.uid())
  ));
create policy conversations_participants on public.conversations for select to authenticated
  using (user_id = (select auth.uid()) or vision_private.owns_business(business_id));
create policy messages_participants on public.messages for select to authenticated
  using (exists (select 1 from public.conversations c where c.id = conversation_id));
create policy notifications_own on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_mark_read on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy merchant_verifications_own on public.merchant_verifications for select to authenticated
  using (vision_private.owns_business(business_id));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy vision_product_images_read on storage.objects for select to authenticated
  using (bucket_id = 'product-images');
create policy vision_product_images_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and vision_private.owns_business(
    case when split_part(name, '/', 1) ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      and split_part(name, '/', 2) <> '' then split_part(name, '/', 1)::uuid end
  ));
create policy vision_product_images_update on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and vision_private.owns_business(
    case when split_part(name, '/', 1) ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      and split_part(name, '/', 2) <> '' then split_part(name, '/', 1)::uuid end
  ))
  with check (bucket_id = 'product-images' and vision_private.owns_business(
    case when split_part(name, '/', 1) ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      and split_part(name, '/', 2) <> '' then split_part(name, '/', 1)::uuid end
  ));
create policy vision_product_images_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and vision_private.owns_business(
    case when split_part(name, '/', 1) ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      and split_part(name, '/', 2) <> '' then split_part(name, '/', 1)::uuid end
  ));

revoke execute on function
  public.search_local_products(text, double precision, double precision, int),
  public.record_result_interaction(uuid, text),
  public.submit_visit_feedback(uuid, smallint, text),
  public.get_my_feedback_prompts(),
  public.request_availability(uuid, uuid),
  public.respond_to_product_request(uuid, text),
  public.get_my_requests(),
  public.upsert_my_business(text, text, text, double precision, double precision, text[], jsonb, boolean),
  public.get_my_business(),
  public.add_inventory_from_scan(jsonb),
  public.get_my_business_value(int)
from public, anon, authenticated;

grant execute on function
  public.search_local_products(text, double precision, double precision, int),
  public.record_result_interaction(uuid, text),
  public.submit_visit_feedback(uuid, smallint, text),
  public.get_my_feedback_prompts(),
  public.request_availability(uuid, uuid),
  public.respond_to_product_request(uuid, text),
  public.get_my_requests(),
  public.upsert_my_business(text, text, text, double precision, double precision, text[], jsonb, boolean),
  public.get_my_business(),
  public.add_inventory_from_scan(jsonb),
  public.get_my_business_value(int)
to authenticated;
