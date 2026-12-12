# Vision: devir notu (handoff)

> Token biterse ya da başka bir ajan devralırsa buradan devam edilir.
> Her oturum sonunda güncelle. En yeni bilgi en üstte.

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
