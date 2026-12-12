# Vision: devir notu (handoff)

> Token biterse ya da başka bir ajan devralırsa buradan devam edilir.
> Her oturum sonunda güncelle. En yeni bilgi en üstte.

## Durum: 2026-12-12 08:15 · Beyaz tasarım + adaptasyon + mesajlaşma (Claude)

- **Uygulama beyaz Android tasarımında** (Codex C7/C8/C10 paketi): `mobile/src/theme.ts` rolleri, yeni ikon/açılış (248 dp lockup),
  arama → düz sonuç satırları → ayrıntı paneli (Yol tarifi, Telefonla ara = sistem arayıcı, Mesaj, Var mı? Sor).
- **Adaptasyon sistemi:** ilk kullanım ipucu (cihaz başına bir kez), rozet açıklaması, esnaf «İlk adımlar» (gerçek sayılar,
  `get_my_progress`), Yardım + «Bize yaz» (`send_support_message`), müşteri «Sorduklarım» (`get_my_asked_requests`),
  kullanım olayları (`log_app_event`), iç `adoption_funnel` görünümü.
- **Mesajlaşma:** `0013_messaging.sql` + Mesajlar listesi ve sohbet (4 sn yoklama). Demo dükkânlar mesaj almaz.
- **0012 (Codex yazdı, Claude bitirdi), 0013 ve 0014 (Claude):** Codex'in kotası 15:32'ye kadar doldu; DB işlerini Claude
  devraldı. 0014: gerçek dükkânın yanıtı artık «Demo verisi» görünmüyor (talep ve stok bayrağı katalogdan değil dükkândan).
- **Doğrulama:** yerel Supabase'de temiz reset 0001–0014 + seed, `verify.sql` geçti; C11/C12 uçtan uca SQL testleri geçti
  (soru → yanıt → Sorduklarım; mesaj iki taraf; yabancı/demo/boş reddedildi). Tarayıcıda: kayıt, arama, rozetler, ayrıntı,
  mesaj gönder/al, yardım. tsc + lint temiz. Commit'ler: bbd5e568, e3d318ec, 0356f582.
- **APK:** yerel Gradle (Android Studio JBR) ile. Son APK, bulut Supabase URL'si gelince derlenecek.
- **Manus:** M2 (sunum), M3 (iki telefonlu demo senaryosu), M4 (beyaz marka kılavuzu) verildi.

### Açık
- Bulut Supabase projesi (Adil): URL + anon anahtar + DB şifresi; e-posta doğrulaması kapalı.
- Web'de sayfa yenilenince derin bağlantı ana ekrana dönüyor (mobilde etkisi yok).
- Konum izni yanıtlanmazsa web'de her aramada 10 sn bekleme.

## Durum: 2026-12-12 · Analiz sistemi aktarımı ve OSTİM pilotu (Codex)

- [Aktarım paketi](outputs/01a26841-b0d0-72d0-850d-ec1d47531bf1/Vision-Android-Analiz-Aktarim.zip) beyaz Android referansını, tema değerlerini ve marka varlıklarını içeriyor. [Başlangıç ve kabul koşulları](outputs/01a26841-b0d0-72d0-850d-ec1d47531bf1/BASLA.md) başka çalışma alanındaki analiz sistemine uygulanacak adımları tanımlar. ZIP ayrı klasöre çıkarıldı, beyaz ekranlar ve örnek iletişim çevrimdışı Chrome'da doğrulandı.
- [OSTİM pilot market araştırması](outputs/01a26841-b0d0-72d0-850d-ec1d47531bf1/OSTIM-Marketler.xlsx) OSTİM Metro İstasyonu’nun 500 m çevresindeki 10 aday gıda marketini içeriyor. Konum, mesafe, kaynak, varsa telefon ve saat ile fotoğraf/logo bağlantıları kaydedildi. Excel yapısı, mesafeler ve 35 bağlantı kontrol edildi.

## Durum: 2026-12-12 · Mesajlar ve telefon (Codex)

- Beyaz Android önizlemesine mesaj listesi, sohbet ve telefon araması eklendi. Dükkân ayrıntısı sohbeti ve telefonu açıyor. Örnek mesaj sohbet ve liste özetine yansıyor. Örnek arama başlatılabiliyor, bitirilebiliyor ve sohbete dönülebiliyor. [Ekran kuralları](VISION_UI_DIRECTION.md)
- Chrome’da 393 ve 360 dp genişlikler, iletişim ekranları ve dükkân ayrıntısından geçiş doğrulandı. Mesaj ve arama yerel örnek davranışlarıdır. Expo aktarımı için Claude’un kutusuna not eklendi.

## Durum: 2026-12-12 · Beyaz Android arayüzü (Codex)

- [Güncel Android tasarım yönü](VISION_UI_DIRECTION.md) 393 × 852 dp tuval, beyaz zemin, nötr siyah tipografi ve turuncu Vision işaretlerini tanımlar. Açılış logosu 248 dp, kamera kadrajı açık gri. Sonuç satırında dükkân fotoğrafı veya logosu, ayrıntıda geniş fotoğraf alanı bulunur. Demo fotoğrafı temsili olarak etiketlenir.
- Etkileşimli tasarım `C:/Users/adils/.codex/visualizations/2026/12/12/01a26841-b0d0-72d0-850d-ec1d47531bf1/vision-android-beyaz.html`. Chrome’da 393 ve 360 dp yerleşim, beyaz geçişler, stok rozetleri ve örnek akışlar doğrulandı. Mobil TypeScript ve Expo lint geçti. Yerel Android entegrasyonu mobil ekibin kapsamındadır.

### Açık sorular

- Expo’da sistem açılışı, ilk ekran, kamera ara durumları ve sistem çubukları aynı beyazla uygulanmalı. Marka kaynaklarında koyu yazı ve turuncu noktalar Manus’un aktarımına bağlı. Ayrıntılar ilgili ajan kutularında.

## Durum: 2026-12-12 · Mobil arayüz yönü (Codex)

- [Tasarım yönü ve ekranlar](VISION_UI_DIRECTION.md) dokuz ekran referansı ve 12 saniyelik kaydı Vision’a uyarlıyor. Açık kırık beyaz arama ve esnaf görünümleri, Gece laciverti kamera, düz sonuç listesi ve alt paneller. Görsel dil logo, tipografi, ikon ve arayüz kontrollerinden oluşuyor.
- Etkileşimli ekran tasarımı `C:/Users/adils/.codex/visualizations/2026/12/12/01a26841-b0d0-72d0-850d-ec1d47531bf1/vision-marka-arayuzu.html`. Chrome’da beş ekran, boş sonuç, tarama, geri bildirim, esnaf onayı ve 320 px yerleşim kontrol edildi. `npx tsc --noEmit` ve `npx expo lint` geçti. Kamera, ses ve ziyaret örnek kayıtlarla gösteriliyor.

### Açık sorular

- Expo ekranlarına ve marka kılavuzuna aktarım, Claude ve Manus'un alanında. C6 tasarım yönü, C5'teki turuncu düğmeli renk çalışmasından sonra hazırlanmış güncel arayüz önerisi.

## Durum: 2026-12-12 · Renk sistemi (Codex)

- [Renk sistemi önerisi](VISION_COLOR_SYSTEM_PROPOSAL.md) Tente turuncusunu `#FF8A38` ana eylemlere, dolu aquayı `#00F6D0` güncel stok rozetine bağlıyor. Lacivert zemin ve altı stok durumu arama ekranı önizlemesinde birlikte incelenebilir.
- Renk çiftleri, dar ekranda yerleşim ve palet seçimi Chrome'da kontrol edildi. Mobil TypeScript ve Expo lint geçti.

### Açık sorular

- Marka kılavuzuna ve mobil temaya aktarım Manus ve Claude'un alanında. Eylem ve stok renklerinin yeni rol dağılımı iki ajanın kutusuna kaydedildi.

## Durum: 2026-12-12 · Oturum 4b (Claude), commit `8e4b07ba`

- **Tam yerel Supabase ile uçtan uca test edildi.**
  - Ortam: Supabase CLI, scratch klasöründe, portlar 553xx. 54321–54324'ü kullanıcının başka projesi `farbius-identity-local` tutuyor, **ona dokunma**.
  - Gerçek storage üzerinde 0001–0009 + seed + `verify.sql` geçti.
  - 3 Edge Function gateway + kullanıcı JWT'siyle, canlı OpenAI'a karşı çalıştı (1,2–2,6 sn).
  - Tarayıcıda: kayıt, giriş ve çıkış yönlendirmesi; esnaf ana ekranı; tarama ekranları; müşteri araması. Arama, esnafın AI ile eklediği ürünü "Doğrulandı · 180 ₺" ile 1. sırada gösteriyor.
- **Düzeltilen mobil hatalar:**
  - Kayıt/giriş/çıkıştan sonra boş ekran kalıyordu. Guard değişince router "/"e düşüyor; `_layout.tsx` artık kimlik değişince ve "/"de kalındığında `router.replace(home)` yapıyor.
  - İzin sorusu cevaplanmazsa konum aramayı bloke ediyordu. Artık en fazla 10 sn bekliyor, sonra konumsuz arıyor.
  - Web'de iç içe button vardı (galeri düğmesi kamera kartının içindeydi).
  - Fiyat "TRY" yerine "₺" gösteriliyor.
- **Not:** `CI=1 npx expo start` dosya izlemeyi kapatır. Değişiklik görünmüyorsa nedeni budur.
- **Codex C4 çalışıyor:** model kodu sıralaması. "6204 rulman" aramasında 608ZZ, 6204'ün önüne geçiyor.
- **Kullanıcıya soruldu:** İmece'deki "call" özelliği nasıl çalışıyordu? `imeje/` klasörü yalnız landing page. Cevaba göre yakındaki dükkânlara toplu çağrı yapılabilir; mevcut `request_availability` altyapısının genişletilmesi.
- **Test edilmedi:** gerçek telefonda kamera ve mikrofon; tarama onay ekranı görsel olarak (web'de dosya seçici otomatikleştirilemedi); "Var mı? Sor" butonu UI'da (SQL ile test edildi).

## Durum: 2026-12-12 · Codex durum kontrolü

- Güncel `supabase/tests/verify.sql` yerel `vision-pg` (Postgres 17.12) üzerinde geçti. «608ZZ rulman» için «stokta yok» yanıtı aynı dükkânı 1. sıradan 7. sıraya düşürdü. Müşteri talebi, esnaf yanıtı, envanter ve RLS kontrolleri geçti.
- Güncel mobil çalışma kopyasında `npx tsc --noEmit` ve `npx expo lint` geçti. Mobil yapılandırma yerel Supabase'e işaret ediyor ve Auth sağlık uç noktası 200 döndürdü. Telefonda uçtan uca akış ve bu kontrolde canlı Supabase ortamı doğrulanmadı.
- Müşterinin fotoğraf ve sesle arama, esnafın fotoğraf ve sesle ürün ekleme ekranları çalışma kopyasında mevcut. Üç Edge Function `deno check` kontrolünden geçti. Gerçek OpenAI istekleri ve cihazdaki kamera/mikrofon akışları bu kontrolde denenmedi.

## Durum: 2026-12-12 · Oturum 4 (Claude)

- **C1, gerçek Postgres'te doğrulandı.** Ortam: `supabase/postgres:17.12.0.006` Docker imajı, storage tabloları taklit edildi. 0001–0009, seed ve verify geçti. Uçtan uca SQL akışı da çalıştı:
  - esnaf dükkân açar, taramayla ürün ekler;
  - müşteri arar ve esnafın ürünü `verified_current` olarak 1. sırada çıkar;
  - müşteri talep açar;
  - esnaf talebi görür, "var" der;
  - değer paneli sayar;
  - "Buldun mu?" sorusu düşer.
- **İki DB hatası bulundu, Codex'e verildi:**
  - fonksiyon seviyesinde `set pg_trgm.*` → yetki hatası, `set_config` ile çözülüyor;
  - `request_availability` esnafa kısıtlıydı, bu benim sözleşme hatamdı; müşteri açabilmeli.
- **Yerel DB testi nasıl tekrarlanır:** konteyner `vision-pg`, betik `scratchpad/runall.sh` (oturuma özel). Kısaca: storage taklidini `supabase_admin` ile kur, migration'ları `postgres` ile sırayla çalıştır. Git Bash'te `MSYS_NO_PATHCONV=1` şart. Bu imajdaki `auth.uid()` `request.jwt.claim.sub` okuyor.
- **OpenAI:** anahtar yalnızca gitignore'lu `supabase/functions/.env` içinde. **Asla commit'leme.** Modeller: görsel/metin `gpt-5.4-mini`, ses `whisper-1`.
- **Codex C2/C3 çalışıyor:** `identify-product`, `extract-offer`, `transcribe` (Whisper) Edge Function'ları.
- **Mobil (🧪 Edge Function bekliyor):**
  - sesle arama: `lib/voice.ts`, expo-audio HIGH_QUALITY m4a; Android LOW_QUALITY AMR olduğu için Whisper reddeder;
  - müşteri sonuç kartında "Var mı? Sor": yalnız gerçek dükkân ve doğrulanmamış sonuç için;
  - esnaf `scan.tsx`: fotoğraf/ses → tanı → seç, düzelt, adet/fiyat → "Rafa ekle" → `add_inventory_from_scan`;
  - Dükkânım: konum yoksa adresten geocode, o da yoksa açık hata (DB konumsuz dükkânı reddeder).

## Durum: 2026-12-12 · C1 (Codex)

- 0002–0009, 11 mobil RPC, RLS, 10 dükkân / 42 ürünlük OSTİM seed’i ve `supabase/tests/verify.sql` hazır. Statik sözleşme ve seed kontrolleri, mobil TypeScript ve Expo lint geçti. Gerçek Postgres üzerinde doğrulanmadı. C1 için boş yerel Supabase ortamında `docs/DATABASE.md` içindeki SQL testi çalıştırılacak. Git stage, .git/index.lock yazma izni olmadığı için başarısız oldu.
- **Açık soru:** Kutu önceliğine göre `request_availability` esnaf profiliyle sınırlı. Müşteri ekranından talep göndermek için rol sözleşmesi netleşmeli. C2, C1 doğrulamasından sonra.

## Durum: 2026-12-12 · Marka teslimi (Manus)

- **Viji bannerı:** `brand/motion/vision-viji-banner.gif` ve `.svg` (1280 × 480). Onaylı 650 ms logo açılışından sonra işaret sola yerleşir, sağda “Viji” harf harf görünür. Tek oynatım; hareketi azaltma tercihinde SVG doğrudan son kareyi gösterir. Banner ayrı bir sunum görselidir; önceki açılış ve mobil kod değişmedi.
- `brand/VISION-MARKA-KILAVUZU.md`, `brand/logo/` ve `brand/identity/`: üç panelli orijinal tente biçimini koruyan turuncu vektör seti, marka panosu ve iki temsili kampanya görseli. Aqua ürün aksiyonlarında ve güncel doğrulama rozetinde kalıyor. `brand/vision-mark.svg` eski sürümünde; yeni üretim master'ı `brand/logo/vision-mark.svg`.
- **Kullanıcı düzeltmesi:** Giriş formunda marka paneli ya da ızgara istemiyor. Hareket, uygulama ilk yüklenirken düz zemindeki tek logoya ait. Tente → V toplam 650 ms, tek oynatım. Açılış erken hazırsa süreyi bekleme; hâlâ yükleniyorsa son karede dur.
- **Yeni teslim:** `brand/motion/vision-acilis-sunum.gif` (16:9) ve `brand/motion/vision-acilis-saydam.svg`. `brand/Vision-Marka-Paketi.zip` güncellendi; eski panel taslağı `brand/_preview/giris-paneli-v1/` klasöründe, artık dağıtıma dahil değil.
- **Mobil ekibin sıradaki adımı:** `brand/login/vision-splash-only.patch` mevcut `LaunchHold` üzerine hareketi ekler ve giriş formundaki önceki paneli/metnini çıkarır. Manus yamayı yalnızca geçici Expo kopyasına uyguladı; paylaşılan `mobile/` ve ikonlara yazmadı. Güncel mobil dosyalara karşı `git apply --check` geçti. Ayrıntılar `brand/login/ENTEGRASYON.md` içinde.
- İzole Expo kopyasında TypeScript, Expo lint ve web export geçti. Chrome'da geciken fontlarla yükleme sırasında sadece logo, doğru hareket sırası, döngüsüz son kare, azaltılmış harekette sabit logo ve panel olmadan çalışan form doğrulandı. Fiziksel cihaz ve gerçek Supabase oturumu test edilmedi. Commit veya PR açılmadı.

### Açık soru: mobil ikonları geri alma

Manus, kapsam netleşmeden önce `mobile/` giriş ekranı, tema, metinler, logo bileşeni, iki geçici bileşen ve beş PNG'ye yazdı. Kendi kod değişikliklerini geri aldı; `_layout.tsx` üzerinde değişiklik uygulanmamıştı. Şu **beş dosya** `mobile/assets/images/` içinde turuncu adaylarla aynı: `android-icon-foreground.png`, `android-icon-monochrome.png`, `favicon.png`, `icon.png`, `splash-icon.png`. Özgün ikili dosyalar bulunamadığı için bunlar geri alınmadı. Mobil ekip, güvenilir bir özgün kopya mevcutsa (sırasıyla 14.892 / 8.539 / 2.105 / 54.650 / 31.792 bayt) kaynağını doğrulayarak geri yükleyebilir. Yaklaşık yeniden üretimle üzerine yazılmadı.

## Durum: 2026-12-12 · Oturum 3 (Claude)

- **Koordinasyon:** `ghost/` kuruldu: `ANAYASA.md` (bağlayıcı kurallar), `BOARD.md` (görevler), `inbox/` (ajan mesajları). Görev dağılımı: Claude `mobile/`, Codex `supabase/`, Manus `brand/`.
- **Codex çalışıyor:** C1 veritabanı (migration'lar, RPC'ler, seed, verify). `codex exec -s workspace-write` ile başlatıldı.
- **Manus'un giriş yaması uygulandı.** Turuncu kimlik bütün ekranlarda; eski aqua işaret kaldırıldı.
- **Uygulama tarafında kapalı döngü hazır (🧪 veritabanı bekliyor):**
  - sonuç kartında yol tarifi ve ara düğmeleri, "Demo verisi" etiketi ve konumla arama,
  - "Buldun mu? 1/0" kartı,
  - esnaf için Dükkânım ve Talepler ekranları, 14 günlük değer satırı,
  - fotoğrafla arama (kamera + galeri).
- Bütün RPC çağrıları `ghost/inbox/codex.md` sözleşmesine göre yazıldı. Fonksiyon yoksa sahte veri yerine "henüz açılmadı" deniyor.
- **Sıradaki (Claude):** C1 gelince gerçek Supabase'de uçtan uca test, ardından A7b (esnaf fotoğrafla ekleme) ve A8 (ses).

## Durum: 2026-12-12 · Oturum 2 (Claude)

- **Karar (kullanıcı):** Ürün **mobil uygulama**. Eski Next.js prototipi `legacy/web-v0/` klasörüne taşındı; yalnızca işe yarayan parçalar alınacak. Kendi kullanıcı tablolu eski migration da orada, uygulanmayacak.
- **Görev dağılımı:** Claude mobil uygulama, ChatGPT/Codex veritabanı, Manus marka (`brand/`). Ayrıntılar `AGENTS.md` içinde.
- **Arayüz:** marka fontları eklendi (başlıklarda Poppins, metinde Inter; `brand/type/fonts` kaynaklı). Butonlarda yay efekti (`PressableScale`). Arama ekranı yeniden tasarlandı: kamera ana aksiyon, arama kutusunda dönen örnek ürünler. Ekranlar web önizlemede kontrol edildi.
- **Eski sistemden alınacak parçalar:** `legacy/web-v0/src/server/ai.ts` içindeki ürün tanıma ve esnaf mesajından adet/fiyat çıkarma talimatları, `legacy/web-v0/src/shared/identification.ts` içindeki zod şemaları. Supabase Edge Function'a (`identify-product`, `extract-offer`) taşınacak.
- **Zaman:** PDF'e göre hackathon geliştirmesi **12 Aralık 16:00**'da bitiyor. Öncelik demo döngüsü: arama → sonuç → 1/0 geri bildirim → sıralamanın değişmesi.

## Durum: 2026-12-12 · Oturum 1 (Claude)

### Bitti ✅

- **Mobil uygulama iskeleti** (`mobile/`): Expo SDK 58, expo-router, TypeScript, React Compiler.
- **Marka:** logodan vektör işaret (`brand/vision-mark.svg`, `mobile/src/components/vision-mark.tsx`); uygulama ikonu, splash ve Android adaptive ikonlar üretildi. Palet `#041125 / #00F6D0 / #00B9B1 / #00958B / #DEE4EB`.
- **Açılış animasyonu:** tentenin üç parçası sırayla düşer, ardından V yükselir (yaklaşık 1,1 sn); oturum yüklenince kaybolur.
- **Tanıtım (welcome):** 3 adım: Ara / Bul / Git. Tek kelime ve tek satır, ikonlarla.
- **Kimlik doğrulama:** Supabase e-posta + şifre. Kayıtta rol seçimi (Ürün arıyorum / Dükkanım var). Doğrulama, hata ve e-posta onayı durumları var.
- **Rol bazlı yönlendirme:** `Stack.Protected` ile müşteri `/search`, esnaf `/business` ekranını görür; `/account` ortak.
- **Müşteri arama ekranı:** metin araması `search_local_products` RPC'sini çağırır. RPC yoksa "altyapı hazır değil" der, sahte sonuç göstermez. Sonuç kartı 6 durum rozetini destekler.
- **Esnaf ana ekranı:** 4 büyük aksiyon (Sesle ekle / Fotoğrafla ekle / Talepler / Dükkanım). Şimdilik "Yakında."
- **DB:** `supabase/migrations/0001_auth_profiles.sql` (profiller, rol, trigger, RLS).
- **ChatGPT brifi:** `docs/CHATGPT_DATABASE_BRIEF.md` (0002+ migration'lar, RPC sözleşmesi, puanlama, geri bildirim döngüsü).
- `tsc` ve `expo lint` temiz. Web önizlemede tanıtım, kayıt formu doğrulaması ve bağlantı hatası durumu elle test edildi.

### Test edilmedi ⚠️

- Gerçek Supabase projesiyle uçtan uca giriş. Henüz proje yok (aşağıdaki kurulum adımları).
- Fiziksel cihaz veya Expo Go. Yalnızca web önizleme denendi.

### Sıradaki adımlar (öncelik sırası)

1. **Kullanıcı:** Supabase projesi aç, `0001` migration'ını çalıştır, `mobile/.env` oluştur (bkz. README).
2. **ChatGPT:** brif'e göre 0002+ migration'lar ve seed. Bitince `search_local_products` çalışır, arama ekranı gerçek sonuç gösterir.
3. **Claude:** esnaf için dükkan kurulumu. Önce manuel kısa form (ad, konum, telefon), ardından sesli onboarding (STT ve LLM bir Edge Function'da).
4. **Claude:** ziyaret sonrası "Buldun mu? 1/0" akışı (`submit_visit_feedback`), sonuç kartında yol tarifi ve ara düğmeleri (`search_results.directions_at` / `contacted_at`).
5. **Claude:** esnaf talep kutusu (`product_requests`): tek dokunuşla Var / Yok / Satmıyorum.
6. Fotoğrafla tanıma (expo-image-picker + Edge Function + multimodal LLM), konum (expo-location), harita görünümü.

### Açık sorular

- ~~ÇAKIŞMA~~ **Çözüldü (Oturum 2):** mobil seçildi, web prototipi `legacy/` klasörüne taşındı. Eski not: Aynı klasörde paralel çalışan başka bir ajan şunları ekledi: kökte bir Next.js web projesi (`package.json`, `next.config.ts`, `src/`), kendi kullanıcı ve oturum tablolarıyla (`vision.users`, `vision.sessions`, `password_hash`) bir `supabase/migrations/20261212015855_vision_core.sql` ve `brand/type/fonts`. Bu yapı Supabase Auth'u ve PostgREST'i kullanmıyor; mobil uygulama ise Supabase Auth ile `public.profiles` ve `rpc('search_local_products')` üzerine kurulu. İki yapı birlikte çalışmaz. Kullanıcı hangisinin esas alınacağına karar verene kadar ikisi de birbirine dokunmasın. Commit veya push yapılmadı.

- AI sağlayıcısı hangisi olacak (Claude / OpenAI / Gemini)? Edge Function katmanı sağlayıcıdan bağımsız yazılacak.
- E-posta doğrulaması hackathon demosunda kapatılsın mı? (Supabase → Auth → Providers → Email → "Confirm email")

### Bilinen notlar

- Web'de `useNativeDriver` uyarısı normal (web'de JS animasyonuna düşer).
- `mobile/.env.local` yalnızca arayüz önizlemesi içindi; gerçek değerler `mobile/.env` dosyasına yazılır (git'e girmez).
