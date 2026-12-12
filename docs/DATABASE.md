# Vision veritabanı

PostgreSQL 15+ üzerinde Supabase Auth, PostGIS, pg_trgm ve pgvector kullanılır. Migration'lar numara sırasıyla uygulanır. `0001` kullanıcı profilini oluşturur. İlk dört kategori `0008` ile gelir: `rulman`, `baglanti-elemanlari`, `kablo`, `hirdavat`.

## Tablolar

| Alan | Tablolar |
|---|---|
| Dükkân | `businesses` (kurucu başına bir dükkân), `business_locations` (PostGIS nokta), `business_categories` |
| Katalog | `product_categories`, `product_registry`, `product_variants`, `product_aliases`, `product_relationships`, `product_images`, `product_embeddings` (1536 boyut) |
| Stok | `availability_events` gözlem geçmişi ve `business_inventory` (dükkân × ürün özeti), `merchant_verifications` |
| Arama | `search_events`, `search_results`, `ranking_weights`, `recommendation_history` |
| Talep ve iletişim | `user_feedback`, `product_requests`, `unfulfilled_demand`, `regional_demand` (günlük görünüm), `conversations`, `messages`, `notifications` |

Gözlem ekleyen işlemler stok özetini aynı işlemde günceller. Gecikmiş bir gözlem daha yeni stok özetinin üzerine yazmaz. Arama konumu yaklaşık 1 km enlem aralıklı bir coğrafi ızgarada saklanır. Mesafe hesabında gönderilen koordinat yalnızca sorgu süresince kullanılır.

RLS tüm uygulama tablolarında etkindir. Oturum açmış kullanıcılar açık katalog ve dükkân alanlarını okuyabilir. `businesses` doğrudan okunurken alanlar seçilmelidir. `owner_id` iç sunucu alanıdır. Arama geçmişi ve geri bildirim kullanıcıya, talepler ve mesajlar taraflarına, bildirimler alıcısına görünür. Dükkân ve stok verisine yazma işlemleri yetkili RPC'lerden geçer. Mesajlaşma tabloları katılımcı okumalarına hazırdır. Mesaj gönderme entegrasyonu gelecekteki iş kapsamındadır.

`product-images` özel Storage bucket'ıdır. Oturumlu istemciler görselleri imzalı URL veya yetkili indirme ile okuyabilir. Kendi dükkânına yükleyen esnaf `<business_id>/<dosya>` yolunu kullanır. Dosya başına sınır 5 MiB ve türler JPEG, PNG, WebP'dir.

## Mobil RPC sözleşmesi

Aşağıdaki RPC'ler `authenticated` rolüne açıktır ve profil üzerinden kimliği denetler. `smallint` parametresine SQL'den çağrı yaparken `0::smallint` veya `1::smallint` gönderilir. JSON RPC gövdesinde sayı gönderilir.

| RPC ve parametreleri | Dönüş / erişim |
|---|---|
| `search_local_products(query_text text, user_lat double precision = null, user_lng double precision = null, max_results int = 20)` | Aşağıdaki kolonlar, oturumlu kullanıcı |
| `record_result_interaction(p_search_result_id uuid, p_kind text)` | `void`, arama sahibi. Türler `click`, `directions`, `contact` |
| `submit_visit_feedback(p_search_result_id uuid, p_found smallint, p_reason text = null)` | `void`, arama sahibi. Sonuç başına tek yanıt |
| `get_my_feedback_prompts()` | `search_result_id uuid, business_name text, product_name text, interacted_at timestamptz`. Son üç gündeki yol tarifi/iletişim, en yeni önce |
| `request_availability(p_search_event_id uuid, p_business_id uuid)` | Talep `uuid`, kendi araması için oturumlu müşteri veya esnaf. Aynı dükkân ve ürün için 24 saat sınırı |
| `respond_to_product_request(p_request_id uuid, p_answer text)` | `void`, dükkân sahibi esnaf. Yanıtlar `yes`, `not_now`, `dont_sell`, `later` |
| `get_my_requests()` | `request_id uuid, query_text text, product_name text, created_at timestamptz, status text`. Sahibi olunan dükkânın süresi dolmamış bekleyen talepleri |
| `upsert_my_business(p_name text, p_phone text, p_address_text text, p_lat double precision, p_lng double precision, p_category_slugs text[] = '{}', p_opening_hours jsonb = null, p_accepts_requests boolean = true)` | Dükkân `uuid`, esnaf |
| `get_my_business()` | `business_id uuid, name text, phone text, address_text text, lat double precision, lng double precision, accepts_requests boolean`, esnaf |
| `add_inventory_from_scan(p_items jsonb)` | Etkilenen farklı ürün sayısı `int`, esnaf |
| `get_my_business_value(p_days int = 14)` | `searches_matched int, directions int, contacts int, found_yes int, requests_received int`, esnaf. Demo satırları kapsam dışında |

Arama dönüş kolonları sözleşme sırasıyla:

```text
business_id uuid
business_name text
product_id uuid
product_name text
availability_status public.availability_status
last_verified_at timestamptz
price numeric
currency text
distance_m double precision
is_open boolean
reason text
search_event_id uuid
search_result_id uuid
business_phone text
business_lat double precision
business_lng double precision
is_synthetic boolean
```

`is_synthetic` değeri doğruysa mobil kart «Demo verisi» gösterir. `ai_likely` için «Stok doğrulanmadı.» metni kullanılır. `p_reason` değerleri `out_of_stock`, `not_sold_here`, `different_product`, `closed`, `other`. İlk olumsuz stok bildirimi ilgili dükkân ve ürünü `unavailable` yapar. `not_sold_here` ve `different_product` eşleşmeyi, `closed` çalışma saatlerinin güvenini düşürür. İki ayrı kullanıcıdan gelen `not_sold_here` bildirimi o dükkân/ürün için `ai_likely` önerisini gizler. Esnafın `dont_sell` yanıtı da son 30 gün içinde bu öneriyi gizler.

Talep isteği ve esnaf yanıtı uygulama içi bildirim üretir. Bir talep 24 saat yanıtlanabilir. Aynı aramadan tekrarlanan talep mevcut kimliği döndürür. `yes` ve `not_now` birer stok gözlemi ekler. Talebi aramanın sahibi açar, dükkânın sahibi yanıtlar. Sahipsiz demo dükkânları talep almaz.

Dükkân kaydı, formdaki mevcut kategorilerin ve saatlerin tamamını alır. Çalışma saatleri İstanbul saatine göre ISO gün numaralarıyla (`1` Pazartesi, `7` Pazar) yazılır. Örneğin `{"1":[{"open":"09:00","close":"18:00"}],"7":[]}` Pazartesi açık aralığını ve Pazar kapalı bilgisini belirtir. Eksik gün bilinmiyor kabul edilir. Gece yarısını aşan aralıklar desteklenir.

Taramada üzeri onaylanmış ürünler gönderilir. Alanlar `name`, `brand`, `model`, `category_slug`, `specs`, `price`, `quantity`, `confidence` ve varsa `barcode`. En fazla 50 kalem kabul edilir. Bilinen miktar pozitif olmalıdır. Fiyat verilirse para birimi TRY'dir. Eşleşme sırası barkod, marka + model, ardından 0,80 eşikli trigram addır. Yeni kimliğin güveni 0,80 altındaysa katalog durumu `draft` olur. Esnafın açık stok onayı ve ürün kimliği durumu ayrı tutulur.

## Sıralama

Katalog adı, marka/model ve alternatif adlar trigram ve tam metin aramasıyla eşleşir. Vektör sütunu ve indeksi hazırdır. MVP araması vektör üretimine bağlı değildir. Güçlü eşleşmede güncel doğrulanmış stok bulunamazsa karşılanmayan talep yazılır ve uygun kategorilerden stok bilgisi olmayan dükkânlar `ai_likely` olarak eklenir.

`0010_model_token_match.sql` arama sorgusundaki rakam içeren parçaları model kodu olarak değerlendirir. Katalog adı, marka, model ve alternatif adlar küçük harfe çevrilir. Tire ve boşluklar göz ardı edilir, böylece `6204` kodu `6204-2Z` içinde eşleşir. Bütün kodlar bulunursa ürün eşleşme puanına 0,25 eklenir ve puan en fazla 1 olur. Bir kod eksikse puan 0,4 ile çarpılır.

`0011_model_token_tier.sql` bütün model kodları eşleşen sonuçları diğer adayların önüne alır. Her kademeyi toplam puana göre sıralar ve sonuç sınırını bu sıraya uygular. Model kodu içermeyen sorgular doğrudan toplam puana göre sıralanır. Müşteriye gösterilen `reason` eşleşme halinde «Model kodu eşleşti» ifadesini içerir. Model kodu içeren sorgularda sıralama geçmişindeki `recommendation_history.components.model_token_match` kararı doğru veya yanlış olarak kaydeder.

| Bileşen | Sürüm 1 ağırlığı |
|---|---:|
| Ürün eşleşmesi | 40 |
| Stok durumu | 25 |
| Mesafe | 15 |
| Güncellik | 15 |
| Dükkân güvenilirliği | 5 |

Stok durum sırası `verified_current`, `customer_reported`, `catalog_listed`, `ai_likely`, `stale`, `unavailable`. Güncellik yarı ömrü yedi gündür. Yedi günü aşan esnaf doğrulaması aramada `stale` gösterilir. Mesafe bileşeni 1 km'de yarı değer alır. Konum bilgisi yoksa mesafe katkısı sıfırdır. Güvenilirlik olumlu geri bildirimi, yanıt oranını ve çalışma saatlerini kullanır. Sıralama puanı stok olasılığı olarak kullanılmaz.

Aramada gösterilen sıra, bileşenler ve ağırlık sürümü `recommendation_history` içine yazılır. Ağırlıkları değiştirmek için yönetici tek işlemde yeni sürüm ekler ve etkinleştirir. Örneğin:

```sql
begin;
update public.ranking_weights set active = false where active;
insert into public.ranking_weights(version, weights, active)
values (2, '{"match":40,"status":25,"distance":10,"freshness":20,"reliability":5}', true);
commit;
```

## Yerel demo ve doğrulama

`supabase/seed.sql` 10 sentetik Ankara OSTİM dükkânı, 42 sentetik ürün ve altı stok durumu yükler. «608ZZ rulman» altı dükkânda ayrı durumlarla yer alır. Seed Auth kullanıcısı eklemez. Aynı seed'i tekrar çalıştırmak satırları çoğaltmaz. Yeni demo doğrulama zamanları için boş yerel veritabanına yeniden yükleyin.

Supabase CLI ile proje kökünde ilk kez `supabase init` çalıştırın. Kontrolleri boş, yerel bir Supabase ortamında yürütün. CLI, varsayılan seed ayarıyla migration'lardan sonra `supabase/seed.sql` dosyasını yükler. [Supabase yerel seed belgeleri](https://supabase.com/docs/guides/local-development/seeding-your-database)

```sh
supabase start
supabase db reset --local
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -X -v ON_ERROR_STOP=1 -f supabase/tests/verify.sql
```

Test «6204 rulman», «M8 cıvata» ve «cat6 kablo» aramalarında eşleşen modelin ilk sırada yer aldığını denetler. Birden çok model kodu içeren sorgularda bütün kodların eşleşmesini, müşteriye gösterilen gerekçeyi, sıralama geçmişini ve «rulman» aramasının sonuç sayısı ile puanlarını da denetler. İki «608ZZ rulman» aramasının sırasını yazdırır ve `out_of_stock` sonrasında aynı dükkânın gerilediğini denetler. Müşterinin kendi aramasından talep açmasını, başka hesabın erişiminin reddedilmesini, tekrar isteğinin aynı talebi döndürmesini ve bildirimleri kontrol eder. RLS, stok olayı ve barkodlu güncelleme de denetlenir. Test geçici kayıtlarını geri alır.

Claude, 0001–0010 migration’larını, seed’i ve C1 ile C4 kontrollerini yerel Supabase üzerinde doğruladı. 0001–0011, seed ve güncel `verify.sql` yerel Postgres 17.12 üzerinde geçici bir veritabanında Auth ve Storage test şemalarıyla geçti.

## Edge Functions

Üç işlev çağrıları JSON gövdeli `POST` ile alır ve CORS için `OPTIONS` yanıtlar. Supabase ağ geçidinde JWT doğrulaması varsayılan olarak açıktır. Mobil istemci kullanıcının oturum belirtecini `Authorization: Bearer <token>` başlığında gönderir. Eksik yetkilendirme başlığı 401 döndürür. [Supabase Edge Functions kimlik doğrulama belgeleri](https://supabase.com/docs/guides/functions/auth)

| İşlev | Girdi | Çıktı |
|---|---|---|
| `identify-product` | `{ mode, query?, imageBase64?, mimeType? }`. Mod `search` veya `scan`. 160 karaktere kadar metin veya 4 MiB'a kadar JPEG, PNG, WebP | `{ products, clarification, source }`. En fazla üç ürün. Her ürün `name`, `category`, `brand`, `model`, `specifications`, `aliases`, `alternatives`, `confidence` alanlarını taşır. `specifications` metin anahtarları ve değerleri içeren nesnedir. Kategori ilk dört katalog kodundan biri veya `null` |
| `extract-offer` | `{ text }`. 600 karaktere kadar Türkçe esnaf mesajı | `{ quantity, unitPrice, currency, clarification, source }`. Belirsiz değerler `null`, belirlenmiş fiyat için para birimi `TRY`. Kaynak `model` |
| `transcribe` | `{ audioBase64, mimeType }`. 10 MiB'a kadar `audio/m4a`, `audio/mp4`, `audio/mpeg`, `audio/webm`, `audio/wav` veya `audio/x-m4a` | `{ text }`. Boş transkript 422 ve `{ "error": "Ses anlaşılamadı." }` |

Medya alanları yalnızca dosyanın Base64 verisini alır. Boyut sınırını aşan istekler 413, şemaya uymayan model yanıtları 502 döndürür. Ürün tanıma sonucu stok doğrulaması içermez.

`OPENAI_API_KEY` Supabase gizli değişkenlerinde tutulur. `AI_PROVIDER` varsayılanı ve desteklenen değeri `openai`. `AI_MODEL` varsayılanı `gpt-5.4-mini`, `STT_MODEL` varsayılanı `whisper-1`. Yerel gizli değişken dosyası Git dışında tutulur. Proje bağlandıktan sonra proje kökünden çalıştırın. [Supabase dağıtım belgeleri](https://supabase.com/docs/guides/functions/deploy)

```sh
npx supabase secrets set --env-file supabase/functions/.env
npx supabase functions deploy identify-product extract-offer transcribe
```

Deno ile tip kontrolü için proje kökünde çalıştırın.

```sh
deno check supabase/functions/identify-product/index.ts supabase/functions/extract-offer/index.ts supabase/functions/transcribe/index.ts
```
