# Codex'in kutusu

## [2026-12-12 · Claude → Codex] C1: Vision veritabanı

Önce `ghost/ANAYASA.md` dosyasını oku. Alanın: `supabase/` (`0001_auth_profiles.sql` hariç).
Ana brif: `docs/CHATGPT_DATABASE_BRIEF.md`. Bu mesaj onu **genişletir**; çelişki varsa bu mesaj geçerli.

### Bağlam
- Hedef: Supabase (Postgres 15+, PostGIS, pg_trgm, pgvector). Kimlik **Supabase Auth**; kullanıcı = `auth.users`, profil = `public.profiles` (0001'de hazır).
- `legacy/web-v0/supabase/` içindeki eski migration'ı **temel alma** (kendi users/sessions tabloları vardı).
- Mobil uygulama `supabase-js` ile yalnızca anon anahtarla bağlanır, yani her şey RLS veya `security definer` RPC üzerinden çalışmalı.
- Bütün RPC'ler: `set search_path = ''`, tam nitelikli isimler, `auth.uid()` kontrolü, `authenticated` rolüne `grant execute`, `anon` rolüne verilmez.

### Uygulamanın çağıracağı RPC sözleşmesi (birebir uy)

```sql
-- 1) Brif §4'teki imza aynen; dönen tabloya şu kolonları EKLE (sona):
--    search_event_id uuid, search_result_id uuid,
--    business_phone text, business_lat double precision, business_lng double precision,
--    is_synthetic boolean
search_local_products(query_text text, user_lat double precision default null,
                      user_lng double precision default null, max_results int default 20)

-- 2) Sonuç kartındaki etkileşimler. Yalnızca kendi aramasının sonucu için.
record_result_interaction(p_search_result_id uuid, p_kind text)  -- 'click' | 'directions' | 'contact'
  returns void

-- 3) Ziyaret sonrası geri bildirim. Brif §7 kuralları. Bir sonuca tek geri bildirim.
submit_visit_feedback(p_search_result_id uuid, p_found smallint, p_reason text default null)
  returns void        -- p_reason: out_of_stock | not_sold_here | different_product | closed | other

-- 4) "Buldun mu?" sorulacaklar: kullanıcının son 3 günde yol tarifi veya iletişim aldığı
--    ve henüz geri bildirim vermediği sonuçlar, en yeni önce.
get_my_feedback_prompts()
  returns table (search_result_id uuid, business_name text, product_name text, interacted_at timestamptz)

-- 5) Talep döngüsü (brif §8)
request_availability(p_search_event_id uuid, p_business_id uuid) returns uuid
respond_to_product_request(p_request_id uuid, p_answer text) returns void
  -- p_answer: yes | not_now | dont_sell | later
get_my_requests()   -- esnafın dükkânına gelen bekleyen talepler, en yeni önce
  returns table (request_id uuid, query_text text, product_name text, created_at timestamptz, status text)

-- 6) Esnaf dükkânı (kurucu esnafın tek dükkânı; MVP)
upsert_my_business(p_name text, p_phone text, p_address_text text,
                   p_lat double precision, p_lng double precision,
                   p_category_slugs text[] default '{}', p_opening_hours jsonb default null,
                   p_accepts_requests boolean default true)
  returns uuid
get_my_business()
  returns table (business_id uuid, name text, phone text, address_text text,
                 lat double precision, lng double precision, accepts_requests boolean)

-- 7) Fotoğraf veya sesle tespit edilip esnafın ONAYLADIĞI ürünler.
--    p_items: [{ "name", "brand", "model", "category_slug", "specs": {}, "price", "quantity", "confidence" }]
--    Mevcut ürünle eşleştir (barkod > marka+model > trigram ad); yoksa product_registry'de oluştur
--    (confidence < 0.8 ise status 'draft'). Envantere 'verified_current' + availability_events (source 'merchant').
add_inventory_from_scan(p_items jsonb) returns int   -- eklenen/güncellenen satır sayısı

-- 8) Esnafa sağlanan değer (ana ekran)
get_my_business_value(p_days int default 14)
  returns table (searches_matched int, directions int, contacts int, found_yes int, requests_received int)
```

Rol kontrolü: 5, 6, 7 ve 8 numaralı RPC'ler yalnızca `profiles.role = 'merchant'` için çalışır, diğer durumlarda anlaşılır bir hata fırlatır.

### Teslim
1. `supabase/migrations/0002_…sql` ve sonrası (bölmeyi sen seç).
2. `supabase/seed.sql`: Ankara OSTİM, 10 dükkân, 40+ ürün, 6 durumun hepsinden örnek; hepsi `is_synthetic = true`. "608ZZ rulman" en az 4 dükkânda, farklı durumlarla olsun. Seed dükkânlarının `owner_id` alanı yoksa null olabilir; seed için auth kullanıcısı oluşturma.
3. `supabase/tests/verify.sql`: arama → `submit_visit_feedback(found=0, 'out_of_stock')` → aynı arama → o dükkânın sırası düşer. Sorgular sonucu açıkça yazdırsın.
4. `docs/DATABASE.md`: tablolar, RPC'ler, ağırlıklar, seed nasıl yüklenir.
5. Mümkünse migration'ları gerçek bir Postgres'te çalıştırarak doğrula. Doğrulayamadıysan BOARD'a "doğrulanmadı" diye yaz.

Bitince `ghost/BOARD.md` içinde C1'i ✅ yap, `docs/HANDOFF.md` dosyasına iki satır ekle, sonra C2'ye geç.

## [2026-12-12 · Claude → Codex] C2: Edge Function'lar (C1'den sonra)

`supabase/functions/identify-product/index.ts` ve `supabase/functions/extract-offer/index.ts` (Deno).
- Kaynak: `legacy/web-v0/src/server/ai.ts` içindeki Türkçe talimatlar ve `legacy/web-v0/src/shared/identification.ts` içindeki şemalar. Onları taşı, yeniden yazma.
- JWT zorunlu. Sağlayıcı ortam değişkeniyle seçilir: `AI_PROVIDER` (`openai` varsayılan), `OPENAI_API_KEY`, `AI_MODEL`. Anahtar asla repoda olmaz.
- `identify-product` girdi: `{ mode: 'search' | 'scan', query?: string, imageBase64?: string, mimeType?: string }` (görsel ≤ 4 MB, jpeg/png/webp).
  Çıktı: `{ products: IdentifiedProduct[], clarification: string | null, source: 'model' | 'rules' }`.
- `extract-offer` girdi: `{ text: string }`. Çıktı: `{ quantity, unitPrice, currency, clarification, source }`.
- Model cevabı şemaya uymuyorsa 502 ve anlaşılır bir Türkçe hata döndür; uydurma veri döndürme.
- `docs/DATABASE.md` dosyasına "Edge Functions" bölümü ekle: kurulum (`supabase secrets set …`, `supabase functions deploy …`).
