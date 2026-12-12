# Vision tasarımını analiz sistemine aktar

## Paketi aç

- **Vision-Android.html** dosyasını tarayıcıda aç. Arama, sonuçlar, mesaj listesi, sohbet, telefon, tarama, esnaf ve açılış görünümleri incelenebilir. Bu dosya, hedef uygulamaya aktarılacak tasarımın etkileşimli referansıdır.
- **vision-tema.json** arka plan, yazı, çizgi, vurgu ve stok durumlarının renklerini, Android ölçülerini ve yazı ailelerini içerir.
- **assets/** güncel Vision logosunu, Poppins ve Inter yazı tiplerini ve yazı tipi lisanslarını içerir. Önizleme bu varlıkları içinde taşır.
- **OSTIM-Marketler.xlsx**, OSTİM Metro İstasyonu merkezli 500 m kuş uçuşu yarıçapta belirlenen 10 aday gıda marketinin araştırma dosyasıdır. Her satırda konum ve kaynak bağlantısı bulunur. Telefon ve çalışma saati kaynakta yayımlandığında eklenmiştir. Fotoğraf ve logo sütunundaki bağlantılar görsel kaynağına veya işletme aramasına gider. Alan taraması ve stok teyidi ayrıdır.

## Uygulamayı devralacak kişiye veya ajana ver

> Açık çalışma alanındaki analiz uygulamasına, bu paketteki Vision Android tasarımını baştan sona uygula. Görsel kararlar için **Vision-Android.html** dosyasını aç ve bütün görünümleri incele. Renk ve ölçüler için **vision-tema.json**, iş sırası ve kabul koşulları için bu belgeye bak. Hedef uygulamanın kendi veri kaynaklarını, kimlik doğrulamasını, yetkilerini, analiz hesaplarını, filtrelerini ve normal giriş noktalarını tespit et. Ekranları bu işlevlerin üzerine kur. Aşağıdaki kontrol listesini gerçek ekranlar üzerinden tamamla ve doğrulanan sonuçları kaydet.

## Uygulama sırası

1. **Mevcut sistemi incele.** Projenin talimatlarını, çalıştırma komutlarını ve ekran rotalarını oku. Açılış, ana analiz görünümü, arama veya filtre, sonuç ve detay, mesajlaşma ve telefon gibi mevcut akışların hangi bileşenlerden açıldığını belirle. Değişiklik öncesinde bir başarılı sonuç ve bir boş ya da hata durumu kaydet.
2. **Temayı uygulama düzeyinde kur.** Ortak tema üzerinden beyaz zemini, nötr siyah metni ve turuncu marka vurgusunu uygula. Android sistem açılışı, kök görünüm, giriş, yükleme, tarama ve alt panellerde aynı beyaz zemini kullan. Sistem çubuklarında uygun kontrastlı koyu simgeler kullan. Açılış logosunu hedef ölçüde ortalanmış, 248 dp genişlikte göster. Üst çubukta küçük marka işareti kullan.
3. **Arama, filtre ve analizi eşleştir.** Referanstaki güçlü başlık, tek baskın eylem, kısa yardımcı kontroller ve sade sonuç satırlarını hedef sistemin mevcut arama ve analiz filtrelerine uygula. Başlıkları hedef alanın diliyle yaz. Uygulamanın mevcut sorguları, sıralaması, özetleri, grafikleri, ayrıntı paneli ve varsa dışa aktarması gerçek veri kaynağından çalışmalı. Grafik etiketleri ve işaretler, renk dışında da anlamı taşımalı.
4. **Sonuç ve ayrıntıyı taşı.** Önce karar için gerekli alanları, sonra varsa tarih ve kaynağı göster. İşletme ekranlarında mevcut fotoğraf veya logoya küçük alan ayır, ayrıntı panelinde görseli büyüt. Görseli olmayan kayıtta mağaza ikonu kullan. Doğrulanmış stokta onay işareti ve tarih, tahminde kesikli çerçeve ve «Stok doğrulanmadı.» metni görünmeli.
5. **İletişim ve taramayı bağla.** Hedefte mevcut olan iletişim özelliğini mesaj listesi, sohbet ve telefon tasarımına eşleştir. Gerçek telefon eylemi geçerli işletme numarasıyla Android sistem arayıcısını açmalı. Mesajlaşma ve tarama yalnızca hedefte çalışan entegrasyona bağlanır. Hazırlanmakta olan eylemler «Yakında.» olarak görünür. Tarama izni ve yükleme görünümü beyaz, canlı kamera görüntüsü çerçeve içinde yer alır.
6. **Veri kaynağı ve durumları göster.** Yükleniyor, boş, bağlantı hatası, izin reddi ve yeniden deneme için gerçek durumları tasarla. Çalışma kitabındaki kamuya açık işletme bilgilerini ve tasarım önizlemesindeki örnek verileri ayrı ele al. Araştırma bilgisi güncel stok kanıtı değildir. Üretim işletme fotoğrafını ilgili işletmeye ait ve kullanım hakkı doğrulanmış bir kaynaktan bağla.

## Kabul kontrolleri

- 393 × 852 dp referansında ve 360 dp genişlikte açılış, arama, sonuç, ayrıntı ve hedefteki iletişim akışları Android cihazda veya emülatörde görsel olarak incelenir. Sistem yazı boyutu büyütüldüğünde metin ve ana kontroller kullanılabilir kalır.
- Açılış → ilk ekran → tarama veya ayrıntı geçişi kayıt altına alınır. Kamera izni açık ve kapalıyken beyaz kabuk tutarlı görünür. Sistem çubukları okunur.
- Aynı filtre ve veri aralığında uygulama öncesi ve sonrası hesaplanan sonuçlar, sıralama, toplamlar ve varsa dışa aktarma karşılaştırılır.
- Bir geçerli arama, boş sonuç ve ağ hatası normal giriş noktalarından denenir. Mesaj veya telefon özelliği varsa başarılı işlem ve geri dönüş kontrol edilir. Örnek veriler görünür etiketli kalır.
- Ekran görüntüleri, çalıştırılan testler, uygulanan dosyalar ve açık kalan entegrasyonlar teslim notuna eklenir.

Önizleme, tarayıcıda denenen bir tasarım referansıdır. Hedef analiz sisteminin platformu ve uygulama dosyaları, aktarım sırasında o çalışma alanında doğrulanır.
