# Vision: Supabase veritabanı brifi (ChatGPT için)

> Bu belgeyi olduğu gibi ChatGPT'ye ver. Görev: Vision'ın Supabase/PostgreSQL veritabanını
> `supabase/migrations/` altına **0002'den başlayan** SQL migration dosyaları olarak kurmak.
> Mobil uygulama (Expo + React Native) bu belgedeki **sözleşmeye** göre yazıldı. İsimleri değiştirme.
> Diğer RPC imzaları: `ghost/inbox/codex.md`. Çalışma kuralları: `ghost/ANAYASA.md`.

## 1. Bağlam (kısa)

Vision, fiziksel dükkanlardaki ürünleri aranabilir yapan bir sistem. İki taraf aynı veriyi besler:

- **Müşteri** ürün arar, dükkana gider ve "Buldun mu? 1/0" geri bildirimi verir.
- **Esnaf** ürün ekler ve gelen "bu ürün sende var mı?" taleplerine tek dokunuşla cevap verir.

Kapalı döngü: işletme kaydı → ürün → arama → öneri → ziyaret → geri bildirim → veri güncellemesi → daha iyi arama.
Asıl değer, bu döngünün ürettiği **doğrulanabilir veri**.

## 2. Mutlak kurallar

1. **Doğrulanmış bilgi ile tahmin asla karışmaz.** Her stok bilgisinin bir `availability_status` değeri ve bir `source` değeri vardır.
2. **Ürün kimliği ≠ dükkan stoğu.** `product_registry` ortak katalogdur; fiyat, stok ve durum `business_inventory` içinde dükkan bazında tutulur.
3. **Geçmiş silinmez.** Gözlemler `availability_events` içine zaman damgasıyla **eklenir**; `business_inventory` bunların özetidir (cache). Tek bir olumsuz geri bildirim dükkanın kayıtlarını silmez.
4. **Geri bildirim gerçek bir aramaya bağlıdır.** `user_feedback`, bir `search_results` satırına bağlanmadan kabul edilmez (spam ve kötü niyet koruması).
5. **Sentetik demo verisi işaretlidir.** Demo verisi taşıyan tablolarda `is_synthetic boolean not null default false` olur ve seed dosyası bunu `true` yapar.
6. **RLS her tabloda açık.** Anahtarlar istemcide yalnızca `anon` anahtarıdır; yetki RLS ile sağlanır.
7. **Konum gizliliği:** `search_events` içinde müşterinin konumu yaklaşık saklanır (yaklaşık 1 km'ye yuvarla, örn. `ST_SnapToGrid`). Ham koordinat saklanmaz.
8. Puanlama ağırlıkları **gerçek olasılık gibi sunulmaz**; arayüz yalnızca durum etiketi ve kısa bir `reason` gösterir.

## 3. Hazır olan (dokunma, üzerine kur)

`supabase/migrations/0001_auth_profiles.sql`:

- `public.user_role` enum: `customer | merchant`
- `public.profiles (id uuid PK → auth.users, role user_role, full_name text, created_at, updated_at)`
- `public.set_updated_at()` trigger fonksiyonu. Diğer tablolarda da kullan.
- `handle_new_user()` trigger'ı: kayıt metadata'sından profil oluşturur.
- RLS: kullanıcı yalnızca kendi profilini okur, yalnızca `full_name` alanını güncelleyebilir.

## 4. Uygulamanın şu an çağırdığı sözleşme (birebir uy)

```sql
create type public.availability_status as enum (
  'verified_current',   -- Güncel olarak doğrulandı (esnaf veya güvenilir kaynak, yakın zamanda)
  'customer_reported',  -- Müşteri bulduğunu bildirdi (tarihli; stok garantisi değil)
  'catalog_listed',     -- Dükkanın kataloğunda var, güncel stok bilinmiyor
  'ai_likely',          -- AI eşleştirmesi; kesin stok bilgisi yok
  'stale',              -- Geçmişte vardı, yeniden doğrulanmalı
  'unavailable'         -- Yakın zamanda "yok" bildirildi
);

-- Uygulama bunu supabase.rpc('search_local_products', {...}) ile çağırıyor.
create function public.search_local_products(
  query_text   text,
  user_lat     double precision default null,
  user_lng     double precision default null,
  max_results  int default 20
) returns table (
  business_id         uuid,
  business_name       text,
  product_id          uuid,          -- null olabilir (ai_likely satırlarında ürün kaydı olmayabilir)
  product_name        text,
  availability_status public.availability_status,
  last_verified_at    timestamptz,   -- null olabilir
  price               numeric,       -- null olabilir
  currency            text,          -- 'TRY' gibi; null olabilir
  distance_m          double precision, -- konum yoksa null
  is_open             boolean,       -- saat bilgisi yoksa null
  reason              text,          -- Türkçe, kısa: "Esnaf 2 gün önce doğruladı · 450 m"
  search_event_id     uuid,          -- geri bildirim ve talep için
  search_result_id    uuid,
  business_phone      text,
  business_lat        double precision,
  business_lng        double precision,
  is_synthetic        boolean        -- true ise arayüz "Demo verisi" der
);
```

Davranış:

- `authenticated` rolüne `execute` izni ver; `anon` çağıramasın.
- Her çağrı bir `search_events` satırı ve gösterilen her sonuç için sıralamasıyla birlikte bir `search_results` satırı yazar. `search_results.id`, ileride geri bildirimin bağlanacağı anahtardır.
- Eşleştirme: `product_registry.canonical_name` + `product_aliases` + marka/model üzerinde `pg_trgm` benzerliği ve tam metin araması. Embedding (pgvector) için kolon ve indeks hazır olsun ama MVP'de boşsa sorgu yine çalışsın.
- Doğrulanmış sonuç yoksa: aranan kategoriyle ilgili dükkanları `ai_likely` olarak döndür **ve** `unfulfilled_demand` kaydı aç (bkz. §6).
- Sıralama: §5'teki açıklanabilir ağırlıklı puan. Sadece mesafe değil.

## 5. Öneri puanı (açıklanabilir, sonra ML'e geçilebilir)

`score = w1·eşleşme + w2·durum + w3·tazelik + w4·yakınlık + w5·geri_bildirim + w6·cevap_oranı + w7·açık_mı`

- Başlangıç ağırlıkları: ürün eşleşmesi **40**, stok durumu **25**, mesafe **15**, güncellik **15**, işletme güvenilirliği **5**.
- Ağırlıkları kodun içine gömme, `ranking_weights` tablosunda tut (versiyonlu). `recommendation_history` hangi ağırlık versiyonuyla, hangi sırada, hangi bileşen puanlarıyla gösterildiğini kaydetsin. Bu kayıt ileride Learning-to-Rank eğitim verisi olacak.
- Durum puanı sırası: `verified_current` > `customer_reported` > `catalog_listed` > `ai_likely` > `stale` > `unavailable`.
- Tazelik: son doğrulamadan geçen süreyle üstel azalma (örn. yarı ömür 7 gün).
- Örnek beklenti: 200 m'deki doğrulanmamış dükkan yerine 500 m'deki güncel doğrulanmış dükkan önce gelebilir.

## 6. Kurulacak tablolar

Her tabloda uygun olduğu ölçüde: `id uuid default gen_random_uuid()`, `created_at`, `updated_at` (+trigger), `source` (kimden/nereden geldi), `is_synthetic`.

| Tablo | Amaç / kritik kolonlar |
|---|---|
| `businesses` | `owner_id → profiles`, `name`, `description`, `phone`, `whatsapp`, `opening_hours jsonb` (gün bazlı), `accepts_requests boolean` (talep bildirimi almayı kabul), `verification_status` |
| `business_locations` | `business_id`, `address_text`, `geo geography(Point,4326)` + GIST index, `district`, `city` |
| `business_categories` | dükkan ↔ kategori (çoka çok) |
| `product_categories` | ağaç yapısı (`parent_id`), `slug`, `name_tr` |
| `product_registry` | ortak ürün kimliği: `canonical_name`, `brand`, `model`, `category_id`, `specs jsonb`, `barcode` (unique, null olabilir), `identity_confidence numeric(3,2)`, `status` (`draft`/`confirmed`). Belirsiz ürünler `draft` kalır. |
| `product_variants` | boyut/renk vb. |
| `product_aliases` | eş anlamlı ve alternatif adlar (`alias`, `locale`), trigram index |
| `product_relationships` | `equivalent_of`, `compatible_with`, `alternative_to` |
| `product_images` | Storage yolu, `uploaded_by`, `business_id` |
| `product_embeddings` | `product_id`, `kind` (`text`/`image`), `embedding vector(…)`, `model` |
| `business_inventory` | dükkan × ürün özeti: `availability_status`, `price`, `currency`, `quantity` (null olabilir), `last_verified_at`, `last_event_id`, `confidence`. unique(business_id, product_id) |
| `availability_events` | **append-only** gözlem kaydı: `business_id`, `product_id`, `status`, `source` (`merchant`/`customer_feedback`/`request_reply`/`ai`/`import`), `actor_id`, `search_result_id` (varsa), `observed_at`. Insert sonrası trigger `business_inventory`'yi günceller. |
| `merchant_verifications` | esnafın toplu "hepsi duruyor" onayları vb. |
| `search_events` | `user_id`, `query_text`, `query_kind` (`text`/`image`/`voice`), `identified_product_id`, `approx_geo` (yuvarlanmış), `result_count` |
| `search_results` | `search_event_id`, `business_id`, `product_id`, `rank`, `score`, `availability_status_shown`, `clicked_at`, `directions_at`, `contacted_at` |
| `recommendation_history` | sıralama bileşenleri + ağırlık versiyonu |
| `ranking_weights` | `version`, `weights jsonb`, `active boolean` |
| `user_feedback` | `search_result_id` (**zorunlu**, unique: bir sonuca bir geri bildirim), `user_id`, `found smallint check (found in (0,1))`, `reason` enum (`out_of_stock`/`not_sold_here`/`different_product`/`closed`/`other`), `note` |
| `product_requests` | müşteri → dükkan "var mı?" talebi: `search_event_id`, `business_id`, `product_id`/`query_text`, `status` (`pending`/`yes`/`not_now`/`dont_sell`/`later`/`expired`), `responded_at`, `expires_at` |
| `regional_demand` | bölge × ürün × gün toplamları (görünüm veya periyodik tablo) |
| `unfulfilled_demand` | sonuç bulunamayan aramalar |
| `conversations`, `messages` | müşteri ↔ dükkan; `messages.kind` (`text`/`voice`/`image`), `audio_path`, `transcript`, `extracted jsonb` (öneri; onaysız kayda geçmez) |
| `notifications` | `user_id`, `kind`, `payload jsonb`, `read_at` |

## 7. Geri bildirimin veriyi gerçekten değiştirmesi (MVP'nin kalbi)

`user_feedback` insert trigger'ı ya da `submit_visit_feedback(p_search_result_id uuid, p_found smallint, p_reason text default null)` RPC'si:

- `found = 1` → `availability_events` içine `customer_reported` olayı. Eşleşme gücü artar.
- `found = 0` + `out_of_stock` → bu dükkan × ürün için `unavailable` olayı (yalnızca o ürün).
- `found = 0` + `not_sold_here` → eşleşme güveni düşer. Tekrarlanırsa `ai_likely` satırı üretilmez.
- `found = 0` + `different_product` → ürün kimliği eşleşme güveni düşer; stok değişmez.
- `found = 0` + `closed` → dükkanın saat bilgisi güveni düşer; stok değişmez.
- Aynı kullanıcı aynı sonuca ikinci kez geri bildirim veremez. Kullanıcı yalnızca kendi araması için verebilir.

## 8. Talep döngüsü (demand-driven growth)

- `request_availability(p_search_event_id uuid, p_business_id uuid)`: talep oluşturur, esnafa `notifications` satırı yazar. Yalnızca `accepts_requests = true` olan dükkanlara gider. Aynı dükkana aynı ürün için 24 saatte en fazla 1 talep.
- `respond_to_product_request(p_request_id uuid, p_answer text)`: yalnızca dükkan sahibi çağırabilir. `yes` → `verified_current` olayı, `not_now` → `unavailable`, `dont_sell` → eşleşme güveni düşer. Müşteriye bildirim yazar.

## 9. RLS özeti

- Herkes (`authenticated`): dükkanların herkese açık alanlarını, konumlarını, kataloğu ve envanter özetini okuyabilir.
- Esnaf: yalnızca kendi `businesses` / `business_locations` / `business_inventory` kayıtlarını yazar.
- Müşteri: yalnızca kendi `search_events`, `user_feedback`, `product_requests`, `conversations` kayıtlarını görür.
- `availability_events`, `search_results`, `recommendation_history`: istemciden doğrudan yazılamaz, yalnızca RPC'ler (`security definer`, `set search_path = ''`) yazar.
- Storage: `product-images` bucket'ı. Esnaf yalnızca kendi `business_id/` klasörüne yükler, 5 MB sınırı, yalnızca görsel türleri.

## 10. Teslim etmeni istediklerim

1. `supabase/migrations/0002_extensions_and_enums.sql`: `postgis`, `pg_trgm`, `vector`, enum'lar.
2. `0003_catalog_and_business.sql`, `0004_inventory_and_events.sql`, `0005_search_and_ranking.sql`, `0006_feedback_requests_messaging.sql`, `0007_rls_policies.sql`. Bölmeyi değiştirebilirsin, sıra mantıklı olsun.
3. `supabase/seed.sql`: **Ankara OSTİM** örneğinde 8–12 sentetik dükkan, 40+ ürün (rulman, cıvata, kablo, hırdavat), karışık durumlar. Hepsi `is_synthetic = true`. Ürünlerden biri `608ZZ rulman` olsun.
4. `supabase/tests/verify.sql`: döngüyü kanıtlayan sorgular. Arama → sonuç → `found=0, out_of_stock` geri bildirimi → aynı arama tekrar → o dükkanın sırası düşmüş olmalı.
5. Kısa bir `docs/DATABASE.md`: tablolar, RPC'ler ve ağırlıkların nasıl değiştirileceği.

## 11. Yapma

- `legacy/web-v0/supabase/` içindeki eski migration'ı (kendi `users`/`sessions` tabloları) temel alma. Kimlik doğrulama **Supabase Auth** ve `public.profiles` üzerinden yapılır.

- Ödeme, kurye, ERP, muhasebe tabloları ekleme.
- `search_local_products` imzasını veya dönen kolon adlarını değiştirme. Değişmesi gerekirse önce sor.
- Sentetik veriyi `is_synthetic` olmadan ekleme.
- Service-role anahtarı gerektiren bir akışı istemciye taşıma.
