# Vision mobil arayüz yönü

Vision’ın mağaza tabelasını çağrıştıran özgün logosu açık zeminde üst çubuğa yerleşir. Arama ve esnaf ekranları kırık beyaz, ana kontroller Gece laciverti, küçük yön işaretleri koyu turuncudur. İki tipografi ölçeği, düz listeler ve ince ayırıcılar arama ile stok bilgisine alan açar. Kamera için Gece laciverti, açık yazı ve turuncu kadraj köşeleri kullanılır.

## Referanslardan alınan kararlar

| Referans | Vision’daki karşılığı |
| --- | --- |
| Dott, konum ekranı | Konum üstte kısa ve okunur. Mesafe sonuç satırına girer. Liste öncelikli prototipte konum bilgisi ve ziyaret akışı aramanın yanında kalır. |
| stoic., karşılama, Premium, değerlendirme ve ana ekran | Açılışta tek marka işareti. Aramada bir baskın eylem. Tekrarlanan sonuçlarda ayırıcı çizgiler. Ziyaret geri bildiriminde eşit boyutlu Evet ve Hayır. |
| Headway, ana ekran ve iki kamera referansı | Kamera ve ses arama alanının hemen yanında. Tarama, kendi kadrajı ve tek kısa yönlendirmesi olan ayrı bir ekran. |
| Thumbtack, açılış | Mevcut Vision işaretinin küçük ölçekte ve düz zeminde okunması. Açılış yüzeyinde yalnız logoya yer verilir. |
| Ekran kaydı, 0–5 sn ve 6–12 sn | Sonuç detayları ve esnaf onayı alt panelden açılır. Gönderimden önce seçim özeti, gönderimden sonra net geri bildirim görünür. Açılıştan sonraki sayfada metin ve boşluk hiyerarşisi tutarlı ilerler. |

## Ekranlar

- **Arama.** Konum, ürün adı veya model kodu için tek alan, iki eşit ağırlıklı giriş kısayolu. «Fotoğrafla ara» ayrı tarama ekranını, «Sesle ara» kısa onay panelini açar.
- **Sonuçlar.** Sorgu başlıkta kalır. Satırda mesafe, dükkân, ürün ve varsa fiyat. Stok durumu ile tarih aynı satırda, ayrıntılar alt panelde. «Olası» kesikli çerçevede ve «Stok doğrulanmadı.» ile gösterilir. Örnek ziyaret, eşit boyutlu Evet ve Hayır ile devam eder.
- **Esnaf.** «Sesle ürün ekle» tek dolu ana eylem. Fotoğraf ikincil eylem. Ürün adı, adet ve fiyat kayıttan önce özetlenir. Taleplerde üç yanıt aynı satırda, eşit boyutta.
- **Açılış.** Düz yüzeyde Vision. Üretim açılış animasyonu ve Expo entegrasyonu mobil ekibin kapsamındadır.

## Uygulama değerleri

| Rol | Değer |
| --- | --- |
| Açık zemin / alt panel | `#F7F4ED` / `#FFFDFA` |
| Metin ve ana düğme / ikincil yazı | `#041125` / `#54514B` |
| Pasif ayırıcı / kontrol sınırı | `#D9D4C9` / `#8C8173` |
| Tente turuncusu / koyu vurgu | `#FF8A38` / `#A64219` |
| Dolu güncel doğrulama / kesikli stok tahmini / yok | `#00F6D0` / `#765113` / `#9C342E` |
| Diğer stok metinleri | Müşteri bildirdi `#176864`, Katalogda `#404956`, Eski bilgi `#6B635A` |

Başlık Poppins SemiBold, gövde Inter. Mobil yatay boşluk 22, dar ekranda 16. Sık kullanılan kontroller 44–56 dp. Açık zeminde Gövde Gece ile 17,19:1 ve ikincil yazı 7,20:1 kontrast verir. Kontrol sınırı 3,47:1, koyu turuncu 5,60:1. Açık renk uygulama görünümü bu tasarımın önerisidir. Prototipte örnek kayıtlar, kamera, ses ve ziyaret davranışları yerel örneklerle gösterilir.
