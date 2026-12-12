# Vision için renk sistemi önerisi

Tente turuncusu `#FF8A38`, yeni logodan alınan ana eylem rengidir. Lacivert zemin arama ve esnaf ekranlarının tabanını oluşturur. Sonuçlarda güncel olarak doğrulanan stok, dolu aqua rozetiyle işaretlenir.

## Renk rolleri

| Temadaki rol | Değer | Ekrandaki kullanım |
| --- | --- | --- |
| `bg` | `#041125` | Sayfa zemini ve canlı dolgular üzerindeki koyu yazı |
| `surface` / `surfaceHigh` | `#0A1C36` / `#10264A` | Arama alanı ve kartlar / ikincil düğmeler |
| `border` / `controlBorder` | `#1C3358` / `#607896` | Pasif kart kenarı / sınırın etkileşimi belirttiği kontroller |
| `text` / `textMuted` | `#F4F7FB` / `#93A3BA` | Birincil yazı / tarih, açıklama ve giriş ipucu |
| `action` / `onAction` | `#FF8A38` / `#041125` | Ana eylem dolgusu ve üzerindeki yazı veya ikon |
| `actionPressed` | `#E8752B` | Turuncu düğmenin basılı durumu |
| `actionFocus` | `#FFAE73` | Koyu yüzeyde form odağı ve klavye odak halkası |
| `actionSubtle` | `#2C211F` | Seçili rol veya kayıt durumu gibi hafif vurgular. Yazı ve ikon `#FF8A38` |
| `actionInset` | `#FFC295` | Turuncu fotoğraf kartındaki galeri ikonu zemini. İkon `#041125` |
| `aqua` / `onAqua` | `#00F6D0` / `#041125` | Güncel doğrulama rozetinin dolgusu ve yazısı |
| `brandCore` / `brandIvory` | `#C74B16` / `#FFF6EC` | Logonun koyu tente paneli ve kırık beyaz V’si |

## Ekrana uygulama

- **Arama.** Arama oku ve geniş «Fotoğrafla bul» kartı turuncudur. «Sesle» kartının ikonu turuncudur, kart lacivert yüzeyde kalır. «Yol tarifi» belirgin konturlu lacivert düğme, «Ara» yükseltilmiş lacivert düğmedir. Uzun sonuç listelerinde kartlar boyunca aqua stok rozetleri kolay taranır.
- **Esnaf ve giriş.** Kurulum gerekiyorsa «Dükkânım», tarama adımında «Rafa ekle», girişte «Giriş yap» ana turuncu eylemdir. Diğer kısayollar lacivert yüzey kullanır. «Buldun mu?» seçenekleri eşit görsel ağırlıkta sunulur.
- **Temaya geçiş.** `mobile/src/theme.ts` içindeki eylem ve stok renkleri ayrı rollere bağlanır. Ortak `Button` ve alan odağı, arama ve esnaf ekranlarındaki ana eylemler ile rozetler bu rollere göre gözden geçirilir. Temsili sonuçlar «Demo verisi» etiketini taşır.

## Stok rozetleri

| Durum | Görünüm |
| --- | --- |
| `verified_current` | Dolu `#00F6D0`, koyu yazı ve onay simgesi. «Doğrulandı» ve varsa son kontrol tarihi |
| `customer_reported` | `#00B9B1` kontur ve metin. «Müşteri bildirdi» ve varsa tarih |
| `catalog_listed` | `#DEE4EB` kontur ve metin. «Katalogda» |
| `ai_likely` | `#F5B84B` kesikli kontur ve metin. «Olası» yanında «Stok doğrulanmadı.» |
| `stale` | `#5E7190` kontur, `#93A3BA` metin. «Eski bilgi» ve varsa eski kontrol tarihi |
| `unavailable` | `#FF6B6B` kontur ve metin. «Yok» |

## Kontrast kontrolü

Lacivert yazı ile Tente turuncusu **8,04:1**, basılı turuncu **6,30:1**, aqua **13,57:1**. İkincil metin kart zemini üzerinde **6,65:1**, yükseltilmiş yüzeyde **5,86:1**. Altı stok rozetindeki en düşük metin kontrastı **6,14:1**. Kontrol sınırı `#607896`, yükseltilmiş lacivert üzerinde **3,31:1**. Oranlar tanımlı renk çiftleri üzerinden hesaplandı.
