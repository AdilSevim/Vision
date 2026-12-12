-- Optional demo data. Fixed IDs make repeated loads safe. No auth accounts.
begin;

insert into public.businesses(id, name, description, accepts_requests, verification_status, is_synthetic)
select ('60000000-0000-4000-8000-' || lpad(shop.n::text, 12, '0'))::uuid,
       shop.name, 'Sentetik OSTİM demo dükkânı', false, 'unverified', true
from (values
  (1, 'OSTİM Demo Rulman'), (2, 'Demo Mil ve Yatak'), (3, 'Demo Teknik Rulman'),
  (4, 'Demo Mekanik Market'), (5, 'Demo Sanayi Parça'), (6, 'Demo Bağlantı Merkezi'),
  (7, 'Demo Cıvata Deposu'), (8, 'Demo Elektrik ve Kablo'), (9, 'Demo Endüstri Kablo'),
  (10, 'Demo Hırdavat')
) shop(n, name)
on conflict (id) do nothing;

insert into public.business_locations(business_id, address_text, geo, district, city, is_synthetic)
select b.id, 'OSTİM · Demo konumu',
  extensions.st_setsrid(extensions.st_makepoint(shop.lng, shop.lat), 4326)::extensions.geography,
  'Yenimahalle', 'Ankara', true
from (values
  (1, 32.74520, 39.97110), (2, 32.74650, 39.97220), (3, 32.74840, 39.97060),
  (4, 32.75030, 39.97280), (5, 32.74720, 39.96970), (6, 32.75170, 39.97410),
  (7, 32.75130, 39.96920), (8, 32.74380, 39.97370), (9, 32.74490, 39.97510),
  (10, 32.74930, 39.97550)
) shop(n, lng, lat)
join public.businesses b on b.id = ('60000000-0000-4000-8000-' || lpad(shop.n::text, 12, '0'))::uuid
where b.is_synthetic
on conflict (business_id) do nothing;

insert into public.business_categories(business_id, category_id, is_synthetic)
select b.id, c.id, true
from (values
  (1, 'rulman'), (2, 'rulman'), (3, 'rulman'), (4, 'rulman'), (5, 'rulman'),
  (5, 'hirdavat'), (6, 'baglanti-elemanlari'), (6, 'rulman'), (7, 'baglanti-elemanlari'),
  (8, 'kablo'), (9, 'kablo'), (10, 'hirdavat')
) shop(n, slug)
join public.businesses b on b.id = ('60000000-0000-4000-8000-' || lpad(shop.n::text, 12, '0'))::uuid
join public.product_categories c on c.slug = shop.slug
where b.is_synthetic
on conflict (business_id, category_id) do nothing;

insert into public.product_registry(id, canonical_name, model, category_id, identity_confidence, status, source, is_synthetic)
select ('61000000-0000-4000-8000-' || lpad(p.n::text, 12, '0'))::uuid,
       p.name, p.model, c.id, 0.95, 'confirmed', 'import', true
from (values
  (1, '608ZZ rulman', '608ZZ', 'rulman'),
  (2, '6000 2RS rulman', '6000 2RS', 'rulman'),
  (3, '6001 ZZ rulman', '6001 ZZ', 'rulman'),
  (4, '6002 2RS rulman', '6002 2RS', 'rulman'),
  (5, '6201 ZZ rulman', '6201 ZZ', 'rulman'),
  (6, '6202 2RS rulman', '6202 2RS', 'rulman'),
  (7, '6203 ZZ rulman', '6203 ZZ', 'rulman'),
  (8, '6204 2RS rulman', '6204 2RS', 'rulman'),
  (9, '6302 ZZ rulman', '6302 ZZ', 'rulman'),
  (10, 'UCP 204 yataklı rulman', 'UCP 204', 'rulman'),
  (11, 'M4x16 alyan cıvata', 'M4x16', 'baglanti-elemanlari'),
  (12, 'M5x20 alyan cıvata', 'M5x20', 'baglanti-elemanlari'),
  (13, 'M6x20 altıköşe cıvata', 'M6x20', 'baglanti-elemanlari'),
  (14, 'M8x30 altıköşe cıvata', 'M8x30', 'baglanti-elemanlari'),
  (15, 'M10x40 flanşlı cıvata', 'M10x40', 'baglanti-elemanlari'),
  (16, 'M12x50 galvaniz cıvata', 'M12x50', 'baglanti-elemanlari'),
  (17, 'M6 fiberli somun', 'M6', 'baglanti-elemanlari'),
  (18, 'M8 düz pul', 'M8', 'baglanti-elemanlari'),
  (19, 'M10 yaylı rondela', 'M10', 'baglanti-elemanlari'),
  (20, '4.2x19 sac vidası', '4.2x19', 'baglanti-elemanlari'),
  (21, 'NYM 3x1.5 elektrik kablosu', 'NYM 3x1.5', 'kablo'),
  (22, 'NYM 3x2.5 elektrik kablosu', 'NYM 3x2.5', 'kablo'),
  (23, 'H07V-K 1.5 mm siyah kablo', 'H07V-K 1.5', 'kablo'),
  (24, 'H07V-K 2.5 mm mavi kablo', 'H07V-K 2.5', 'kablo'),
  (25, 'Cat6 UTP ağ kablosu', 'Cat6', 'kablo'),
  (26, 'RG6 koaksiyel kablo', 'RG6', 'kablo'),
  (27, '2x0.75 hoparlör kablosu', '2x0.75', 'kablo'),
  (28, '4x1.5 kumanda kablosu', '4x1.5', 'kablo'),
  (29, 'NYY 3x4 enerji kablosu', 'NYY 3x4', 'kablo'),
  (30, 'H05VV-F 3x1 uzatma kablosu', 'H05VV-F 3x1', 'kablo'),
  (31, '10 mm lokma anahtarı', null, 'hirdavat'),
  (32, '13 mm kombine anahtar', null, 'hirdavat'),
  (33, 'T20 torx uç', 'T20', 'hirdavat'),
  (34, 'PH2 yıldız tornavida', 'PH2', 'hirdavat'),
  (35, 'HSS 6 mm metal matkap ucu', null, 'hirdavat'),
  (36, 'HSS 8 mm metal matkap ucu', null, 'hirdavat'),
  (37, '115 mm metal kesme diski', null, 'hirdavat'),
  (38, '5 m şerit metre', null, 'hirdavat'),
  (39, 'Boru anahtarı 12 inç', null, 'hirdavat'),
  (40, 'İş eldiveni 9 numara', null, 'hirdavat'),
  (41, '14 mm lokma anahtarı', null, 'hirdavat'),
  (42, 'T25 torx uç', 'T25', 'hirdavat')
) p(n, name, model, slug)
join public.product_categories c on c.slug = p.slug
on conflict (id) do nothing;

insert into public.product_aliases(product_id, alias, is_synthetic)
select p.id, a.alias, true
from (values (1, '608 ZZ bilyalı rulman'), (1, 'mini kaykay rulmanı'),
  (13, 'M6 altı köşe civata'), (18, 'M8 rondela'), (25, 'kategori 6 ethernet kablosu')
) a(n, alias)
join public.product_registry p on p.id = ('61000000-0000-4000-8000-' || lpad(a.n::text, 12, '0'))::uuid
where p.is_synthetic
on conflict (product_id, alias, locale) do nothing;

with initial_stock as (
  select p.n + 6 as event_no, p.n as product_no,
    case when p.n <= 10 then 1 + (p.n - 2) % 4
         when p.n <= 20 then 6 + p.n % 2
         when p.n <= 30 then 8 + p.n % 2
         else case when p.n % 3 = 0 then 5 else 10 end end as shop_no,
    (array['verified_current','customer_reported','catalog_listed','ai_likely','stale','unavailable'])[1 + p.n % 6] as status
  from generate_series(2, 42) p(n)
  union all
  select n, 1, n, status from (values
    (1, 'verified_current'), (2, 'customer_reported'), (3, 'catalog_listed'),
    (4, 'ai_likely'), (5, 'stale'), (6, 'unavailable')
  ) examples(n, status)
)
insert into public.availability_events(
  id, business_id, product_id, status, source, price, currency, quantity, confidence, observed_at, is_synthetic
)
select ('62000000-0000-4000-8000-' || lpad(s.event_no::text, 12, '0'))::uuid,
  b.id, p.id, s.status::public.availability_status,
  case s.status when 'ai_likely' then 'ai' else 'import' end::public.availability_source,
  case when s.status in ('verified_current','customer_reported','catalog_listed') then 20 + 3.5 * s.product_no end,
  case when s.status in ('verified_current','customer_reported','catalog_listed') then 'TRY' end,
  case when s.status = 'verified_current' then 5 + s.product_no end,
  case when s.status = 'ai_likely' then 0.50 else 1 end,
  case s.status
    when 'verified_current' then now() - interval '1 hour'
    when 'customer_reported' then now() - interval '1 day'
    when 'stale' then now() - interval '14 days'
    else now() - interval '2 days'
  end,
  true
from initial_stock s
join public.businesses b on b.id = ('60000000-0000-4000-8000-' || lpad(s.shop_no::text, 12, '0'))::uuid
join public.product_registry p on p.id = ('61000000-0000-4000-8000-' || lpad(s.product_no::text, 12, '0'))::uuid
where b.is_synthetic and p.is_synthetic
on conflict (id) do nothing;

commit;
