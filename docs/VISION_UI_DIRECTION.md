# Vision Android arayüz yönü

Vision’ın mağaza tabelasını çağrıştıran özgün logosu beyaz zeminde üst çubuğa yerleşir. Tente ve yazıdaki turuncu ayrıntılar marka vurgusunu taşır. Logo yazısı, başlıklar ve ana kontroller nötr siyahtır. Açılış, arama, sonuçlar, tarama, esnaf ve alt paneller `#FFFFFF` yüzeyi kullanır. Kamera kadrajı açık gri, kadraj işaretleri turuncudur.

## Referanslardan alınan kararlar

| Referans | Vision’daki karşılığı |
| --- | --- |
| Dott, konum ekranı | Konum üstte kısa ve okunur. Mesafe sonuç satırına girer. Liste öncelikli prototipte konum bilgisi ve ziyaret akışı aramanın yanında kalır. |
| stoic., karşılama, Premium, değerlendirme ve ana ekran | Açılışta tek marka işareti. Aramada bir baskın eylem. Tekrarlanan sonuçlarda ayırıcı çizgiler. Ziyaret geri bildiriminde eşit boyutlu Evet ve Hayır. |
| Headway, ana ekran ve iki kamera referansı | Kamera ve ses arama alanının hemen altında. Tarama, kendi kadrajı ve tek kısa yönlendirmesi olan ayrı bir ekran. Beyaz sistem alanları ve açık gri kadraj geçişi sakin tutar. |
| Thumbtack, açılış | Ortada büyük Vision logosu, çevresinde beyaz alan. Açılış logosu hedef Android ölçüsünde 248 dp genişliğinde. |
| Ekran kaydı, 0–5 sn ve 6–12 sn | Sonuç detayları ve esnaf onayı alt panelden açılır. Gönderimden önce seçim özeti, gönderimden sonra net geri bildirim görünür. Açılıştan sonraki sayfada metin ve boşluk hiyerarşisi tutarlı ilerler. |

## Ekranlar

- **Arama.** Konum, ürün adı veya model kodu için tek alan, iki eşit ağırlıklı giriş kısayolu. «Fotoğrafla ara» ayrı tarama ekranını, «Sesle ara» kısa onay panelini açar.
- **Sonuçlar.** Sorgu başlıkta kalır. Dükkân fotoğrafı veya logosu için satır başında 68 dp’ye kadar bir alan ayrılır. Görseli olmayan dükkân sade mağaza ikonu kullanır. Yanında mesafe, dükkân, ürün ve varsa fiyat görünür. Ayrıntılar panelinde görsel genişler. «Doğrulandı» onay simgesi ve tarih taşır. «Olası» kesikli çerçevede ve «Stok doğrulanmadı.» ile gösterilir. Örnek ziyaret, eşit boyutlu Evet ve Hayır ile devam eder.
- **Mesajlar.** Liste satırı dükkân adını, son mesajı ve saatini gösterir. Sohbette dükkân adı üstte, mesaj alanı altta yer alır. Dükkân ayrıntısındaki «Mesaj» doğrudan ilgili konuşmayı açar. Önizlemede yazılan metin aynı konuşmada ve liste özetinde görünür.
- **Telefon.** «Telefonla ara» dükkân ayrıntısından ve sohbet başlığından erişilir. Örnek arama, beyaz zeminde dükkân adı ve durum metniyle gösterilir. Ana düğme alt bölgede, aramayı bitirme düğmesi kırmızıdır. Expo entegrasyonunda arama uygun dükkân numarasıyla sistem arayıcısına aktarılır. Mesaj gönderimi entegrasyon tamamlanana kadar «Yakında.» olarak gösterilir.
- **Esnaf.** «Sesle ürün ekle» tek dolu ana eylem. Fotoğraf ikincil eylem. Ürün adı, adet ve fiyat kayıttan önce özetlenir. Taleplerde üç yanıt aynı satırda, eşit boyutta.
- **Açılış.** Beyaz yüzeyde büyük Vision logosu. Android sistem açılışı, ilk uygulama arka planı ve kamera izin ya da yükleme durumları aynı beyazı kullanır. Durum ve gezinme çubuklarında koyu sistem simgeleri yer alır.

## Uygulama değerleri

| Rol | Değer |
| --- | --- |
| Ekran ve alt panel / tarama yüzeyi | `#FFFFFF` / `#F5F5F5` |
| Metin ve ana düğme / ikincil yazı | `#171717` / `#545454` |
| Pasif ayırıcı / kontrol sınırı | `#E6E6E6` / `#858585` |
| Tente turuncusu / koyu vurgu | `#FF8A38` / `#A64219` |
| Dolu güncel doğrulama / yazısı | `#EAEFEA` / `#314B37` |
| Kesikli stok tahmini / yok | `#575757` / `#9C342E` |
| Diğer stok metinleri | Müşteri bildirdi `#555555`, Katalogda `#5A5A5A`, Eski bilgi `#696969` |

Başlık Poppins SemiBold, gövde Inter. Referans Android tuvali 393 × 852 dp. Yerleşim 360 dp genişliğe uyarlanır. Yatay boşluk 22 dp, dar ekranda 16 dp. Sık kullanılan kontroller en az 48 dp. Beyaz zeminde nötr siyah 17,93:1, ikincil yazı 7,57:1, kontrol sınırı 3,69:1, turuncu vurgu 6,15:1 kontrast verir.

Prototipteki dükkân görseli Alanthebox tarafından çekilmiş, kamu malı bir hırdavat reyonu fotoğrafıdır. Arayüzde «Temsili dükkân fotoğrafı» olarak etiketlenir. [Wikimedia Commons kaynak kaydı](https://commons.wikimedia.org/wiki/File:Hardware_Store.jpg)
