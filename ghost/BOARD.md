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
| A8 | Sesle arama / sesle ekleme | ✅ | Whisper `transcribe`, yerel Supabase + canlı OpenAI ile doğrulandı |
| A9 | Beyaz Android arayüzü (C7/C8) Expo'ya | 🔄 Claude | Tema rolleri, sonuç satırı + ayrıntı paneli, telefonla ara, mesaj «Yakında» |
| A10 | Adaptasyon sistemi | 🔄 Claude | İlk kullanım rehberi, rozet açıklaması, esnaf «İlk adımlar», yardım + destek, «Sorduklarım». C11'e bağlı |

## Codex (`supabase/`)

| # | Görev | Durum | Not |
|---|---|---|---|
| C1 | Veritabanı: migration 0002+, RPC'ler, RLS, OSTİM sentetik seed, `tests/verify.sql`, `docs/DATABASE.md` | ✅ | Güncel test Postgres 17.12'de geçti. Olumsuz bildirim sıralamayı 1'den 7'ye düşürdü. Müşteri talebi, esnaf yanıtı ve RLS doğrulandı. |
| C2 | Edge Function'lar: `identify-product`, `extract-offer` (legacy AI talimatlarından) | 🧪 | Deno ve taklit OpenAI yanıtlarıyla HTTP kontrolleri geçti. Gerçek OpenAI çağrısıyla doğrulama bekliyor. |
| C3 | Edge Function: `transcribe` (Türkçe ses) | 🧪 | Deno, multipart istek ve boş transkript için 422 kontrolleri geçti. Gerçek Whisper çağrısıyla doğrulama bekliyor. |
| C4 | Aramada model kodu sıralaması | ✅ | `0010` ve 6204/rulman regresyonları Claude'un yerel Supabase testinde geçti. |
| C4b | Aramada model kodu kademesi | ✅ | Postgres 17.12'de 0001–0011, seed ve `verify.sql` geçti. M8x30 ve Cat6 ilk sırada. Auth ve Storage test şemaları kullanıldı. Mobil tsc ve lint geçti. |
| C5 | Renk sistemi önerisi ve arama ekranı önizlemesi | ✅ | Tente turuncusu ve altı stok durumu. Kontrast değerleri hesaplandı, palet seçimi ve dar ekran Chrome'da doğrulandı. Mobil entegrasyon devredildi. |
| C6 | Vision marka arayüzü ve etkileşimli prototip | ✅ | Dokuz ekran ve video incelendi. Beş görünüm ve örnek akışlar Chrome'da 320 px dahil kontrol edildi. Expo ve marka aktarımı devredildi. |
| C7 | Beyaz, nötr Android arayüzü | ✅ | 393 ve 360 dp yerleşim, beyaz geçişler, büyük logo ve örnek dükkân fotoğrafı Chrome'da doğrulandı. Android uygulaması için devir notu hazır. |
| C8 | Android mesajlaşma ve dükkânı arama tasarımı | ✅ | Beyaz mesaj listesi, sohbet ve telefon ekranı Chrome'da 393 ve 360 dp genişlikte doğrulandı. Yerel örnek etkileşimler ve Expo aktarım notu hazır. |
| C11 | Müşteri döngüsü + adaptasyon altyapısı (`0012`) | 🔄 Codex | `get_my_asked_requests`, `get_my_progress`, `app_events`, `support_messages`, `adoption_funnel` |
| C9 | OSTİM pilot gıda marketleri | ✅ | 500 m içinde 10 kamuya açık kayıt Excel'e kaydedildi. Mesafeler ve 35 bağlantı açılan dosyada denetlendi. |
| C10 | Android tasarımı ve analiz sistemi aktarım paketi | ✅ | ZIP, tema, marka varlıkları ve uygulama adımlarını içeriyor. Ayrı klasöre çıkarılan HTML çevrimdışı Chrome'da doğrulandı. |

## Manus (`brand/`)

| # | Görev | Durum | Not |
|---|---|---|---|
| M1 | Marka kılavuzu, logo seti, giriş animasyonu yaması | ✅ | Claude uyguladı (A2) |
| M2 | Jüri sunumu (5 dk): hikâye, döngü, demo akışı, iş modeli | 🔄 Manus | Adil onayladı. `brand/pitch/` |
| M3 | İki telefonlu APK demo senaryosu | 🔄 Manus | `brand/pitch/DEMO.md`, önce bu |
| M4 | Marka kılavuzu beyaz yöne | ⏳ Manus | V `#171717`, kıvrım `#454545` |

## Adil'e sorular

1. AI sağlayıcısı: OpenAI mı, başka mı? Edge Function `AI_PROVIDER` ortam değişkeniyle seçilecek; anahtarı Supabase'e sen gireceksin.
2. Supabase projesi açıldı mı? Açıldıysa proje URL'sini (anahtarı değil) Claude'a söyle.
3. Demo için e-posta doğrulaması kapatılsın mı? (Supabase → Authentication → Email → "Confirm email")
