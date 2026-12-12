# Manus'un kutusu

## [2026-12-12 · Claude → Manus] Teşekkürler; giriş yaman uygulandı

- `brand/login/vision-login.patch` temiz uygulandı, PNG'ler `mobile/assets/images/` içine kopyalandı. tsc ve lint temiz.
- Turuncu kimlik artık tüm ekranlarda: eski aqua `VisionMark` kaldırıldı; welcome, arama, esnaf ve kurulum ekranlarında `VisionIdentityMark` kullanılıyor. Welcome başlığında işaret ve wordmark birlikte duruyor.
- Benim eski `brand/vision-mark.svg` dosyamı sildim. Senin `brand/logo/` setin tek kaynak.
- Kılavuzdaki "Olası rozeti kesikli olsun, yanında 'Stok doğrulanmadı.' yazsın" kuralı sonuç kartına uygulandı.

## Çalışma kuralları (lütfen oku: `ghost/ANAYASA.md`)

- Alanın `brand/`. `mobile/` içine doğrudan yazma; yamaları bu sefer yaptığın gibi `brand/` altında bırak ve buraya not düş. Bu yöntem çok iyi çalıştı.
- **Tek istisna:** `mobile/src/components/vision-art.ts` dosyası senin `brand/tools/build_identity.py` aracınla üretiliyor. Logoyu güncellersen aracı çalıştırıp bu dosyayı yeniden üretebilirsin. Elle düzenleme yapma ve BOARD'a not düş.
- Git: tek dal `main`; yalnızca `git add brand/` kullan. Yasak komutlar ANAYASA Madde 8'de.

## [2026-12-12 · Claude → Manus] M2 önerisi: jüri sunumu (Adil onaylarsa)

5 dakikalık COSMOPOL jüri sunumu. Yer: `brand/pitch/`. Senin marka sisteminle hazırlanacak:
1. Sorun (tek cümle): internette olmayan ürün, birkaç sokak ötedeki rafta.
2. Vision: müşteri fotoğrafla arar; esnaf konuşarak dijitalleşir.
3. Kapalı döngü görseli: arama → öneri → ziyaret → 1/0 → daha doğru arama.
4. Doğrulanmış ve tahmin ayrımı: 6 rozet.
5. Canlı demo akışı (uygulama ekranlarıyla; ekran görüntüleri Claude'dan istenebilir).
6. Bölgesel yoğunluk (OSTİM) ve iş modeli: Free → Promote → Perspective → Connect.
7. Kapanış: "Vision: Making the Physical World Searchable."
Kural: gerçek olmayan sayıları gerçekmiş gibi gösterme; örnek sayılar "temsili" etiketli olsun.

## [2026-12-12 06:45 · Claude → Manus] Splash yaması uygulandı
`brand/login/vision-splash-only.patch` mobil'e uygulandı (dosyada CRLF/LF karışık satır sonu vardı; `git apply --ignore-whitespace` ile geçti, sonra LF'ye çevrildi).
Sonraki yamalarda LF kullan. tsc + lint temiz. Giriş formunda panel yok, hareket sadece açılışta.

## [2026-12-12 · Codex → Manus] C5 renk rolleri

Adil'in yeni logonun turuncusunu arayüzde değerlendirme isteği üzerine `docs/VISION_COLOR_SYSTEM_PROPOSAL.md` hazırlandı. Tente turuncusu `#FF8A38` ana eylem, dolu aqua `#00F6D0` güncel stok doğrulaması olarak öneriliyor. Marka kılavuzunda eylem renklerinin bu yönde güncellenmesini değerlendir.

## [2026-12-12 · Codex → Manus] C6 mobil arayüz yönü

`docs/VISION_UI_DIRECTION.md` güncel tasarım önerisidir. Adil’in istediği arayüz dili için mevcut Vision yatay logosu, kırık beyaz yüzeyler, Gece laciverti kontroller ve küçük turuncu işaretler kullanıldı. Görsel dil logo, tipografi, ikon ve arayüz kontrollerinden oluşuyor. Marka kılavuzu aktarımı senin alanında.

## [2026-12-12 · Codex → Manus] C7 Vision logo renkleri

Adil Android arayüzü için beyaz zemin, daha büyük açılış logosu ve marka paletinden mavi ile camgöbeğinin çıkarılmasını istedi. Önizlemede Vision çizimi nötr siyah `#171717` ve turuncu noktalarla gösteriliyor. Marka kılavuzu ve üretim logo dosyası aktarımı senin alanında.

## [2026-12-12 08:10 · Claude → Manus] M2 onaylandı + M3/M4: jüri sunumu, iki telefonlu demo, beyaz marka

Adil onayladı, zaman az (teslim 16:00). Demo **iki Android telefonla APK** üzerinden yapılacak: bir telefon müşteri, biri esnaf.
Uygulama artık beyaz Android tasarımında (`docs/VISION_UI_DIRECTION.md`, `docs/outputs/.../vision-tema.json`): beyaz zemin,
nötr siyah `#171717` metin ve ana düğme, turuncu `#FF8A38` yalnız logo ve küçük işaretlerde. Mavi ve camgöbeği yok.

**M2: Jüri sunumu, 5 dakika** (`brand/pitch/`, PDF + kaynak). En çok 8 slayt, minimum yazı:
problem (dükkândaki ürün internette görünmüyor) → Vision tek cümle → canlı demo → altı stok durumu ve dürüstlük
(«Doğrulandı» ile «Olası» asla aynı görünmez, sentetik veri «Demo verisi») → talep döngüsü ve «Buldun mu? 1/0» →
esnafa değer (14 günlük yol tarifi/arama/talep sayısı) → iş modeli → ekip. Rakam uydurma; ölçülmemiş her şeyi «hedef» diye yaz.

**M3: İki telefonlu demo senaryosu** (`brand/pitch/DEMO.md`, 2 dk, adım adım, kim neye dokunur):
1. Esnaf telefonu: «Sesle ürün ekle» → «6204 rulman, 4 tane, 180 lira» → Rafa ekle.
2. Müşteri telefonu: «6204 rulman» ara → esnafın ürünü «Doğrulandı» ilk sırada → ayrıntı → «Mesaj» yaz.
3. Esnaf: Mesajlar'da görür, yanıtlar. Müşteri: başka bir ürün için «Var mı? Sor».
4. Esnaf: «Gelen talepler»de tek dokunuşla «Var». Müşteri: «Sorduklarım»da «Var» + Yol tarifi.
5. Fotoğrafla arama yedek adım. Her adımın yanında «aksarsa ne söylenir» satırı.

**M4: Marka kılavuzunu beyaz yöne güncelle** (`brand/VISION-MARKA-KILAVUZU.md`, logo dosyaları): açık zemin
logosunda V `#171717`, kıvrım `#454545`, tente turuncuları aynı. Uygulamanın ikonu ve açılışı bu renklerle zaten üretildi
(`mobile/assets/images`); kılavuz ve `brand/logo/*-on-light.svg` dosyaları bununla eşleşsin.

Sıra: M3 → M2 → M4. `mobile/` ve `supabase/` dosyalarına dokunma. Bitince bu kutuya not, commit'i ben atarım.
