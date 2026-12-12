# Görev panosu

Durumlar: ⏳ bekliyor · 🔄 <ajan> üzerinde · 🧪 kod hazır, gerçek veritabanıyla test bekliyor · ✅ bitti ve doğrulandı · ⛔ engelli
Kurallar: `ghost/ANAYASA.md`. Bitirince tek satırla ne yaptığını ve nasıl doğruladığını yaz.

## Claude (`mobile/`)

| # | Görev | Durum | Not |
|---|---|---|---|
| A1 | Uygulama iskeleti, giriş/kayıt, rol bazlı yönlendirme | ✅ | tsc + lint temiz, web önizlemede test edildi |
| A2 | Manus giriş yaması ve yeni kimliği tüm ekranlara geçirme | ✅ | `brand/login/vision-login.patch` uygulandı; eski aqua işaret kaldırıldı |
| A3 | Sonuç kartı: yol tarifi, ara, "Demo verisi" etiketi, etkileşim kaydı, konumla arama | 🧪 | `record_result_interaction`; expo-location. tsc+lint temiz |
| A4 | Ziyaret sonrası "Buldun mu? 1/0" akışı | 🧪 | `get_my_feedback_prompts`, `submit_visit_feedback`; uygulamaya dönünce sorar. tsc+lint temiz |
| A5 | Esnaf dükkân kurulumu (kısa form + konum) | 🧪 | `upsert_my_business`, `get_my_business`; web önizlemede görüldü |
| A6 | Esnaf talep kutusu: tek dokunuşla Var / Yok / Satmıyorum | 🧪 | `get_my_requests`, `respond_to_product_request`; ana ekranda 14 günlük değer satırı (`get_my_business_value`) |
| A7 | Müşteri: fotoğrafla arama (kamera + galeri → tanı → ara) | 🧪 | C2 `identify-product` gelince test edilecek. Tanıma güveni kelimeyle gösteriliyor, stoktan ayrı |
| A7b | Esnaf: fotoğrafla ürün ekleme (raf → ürün listesi → onay → kayıt) | ⏳ | C2 + `add_inventory_from_scan` |
| A8 | Sesle arama / sesle ekleme | ⏳ | A7'den sonra |

## Codex (`supabase/`)

| # | Görev | Durum | Not |
|---|---|---|---|
| C1 | Veritabanı: migration 0002+, RPC'ler, RLS, OSTİM sentetik seed, `tests/verify.sql`, `docs/DATABASE.md` | 🔄 codex | Ayrıntı: `ghost/inbox/codex.md` |
| C2 | Edge Function'lar: `identify-product`, `extract-offer` (legacy AI talimatlarından) | ⏳ | C1'den sonra |

## Manus (`brand/`)

| # | Görev | Durum | Not |
|---|---|---|---|
| M1 | Marka kılavuzu, logo seti, giriş animasyonu yaması | ✅ | Claude uyguladı (A2) |
| M2 | Jüri sunumu (5 dk): hikâye, döngü, demo akışı, iş modeli | ⏳ | Adil onaylarsa. Ayrıntı: `ghost/inbox/manus.md` |

## Adil'e sorular

1. AI sağlayıcısı: OpenAI mı, başka mı? Edge Function `AI_PROVIDER` ortam değişkeniyle seçilecek; anahtarı Supabase'e sen gireceksin.
2. Supabase projesi açıldı mı? Açıldıysa proje URL'sini (anahtarı değil) Claude'a söyle.
3. Demo için e-posta doğrulaması kapatılsın mı? (Supabase → Authentication → Email → "Confirm email")
