# VISION: AI-Native Local Commerce Infrastructure (ürün tanımı, özet)

> Kullanıcının orijinal belgesinin sadeleştirilmiş ve eksiksiz özeti. Kapsam tartışmasında bu dosya esas alınır.
> **Vision: Making the Physical World Searchable.**

## 1. Amaç

Dijitalde olmayan fiziksel dükkanları ve içlerindeki ürünleri insanlar ve ileride diğer yapay zekâ sistemleri için aranabilir yapmak.
E-ticaret, ERP, CRM, stok yazılımı ya da Google Maps alternatifi değil. Asıl değer arayüz değil, **adaptif ve doğrulanabilir fiziksel ticaret veritabanı**.
B2C: yakında ürün arayan müşteri. B2B: dijitalleşip müşteri kazanmak isteyen küçük işletme. İki taraf birbirini besler.

## 2. İlkeler

- Esnafa para ya da zaman kazandırmayan özellik yok. Esnafa yeni dijital iş yükü yok.
- Teknolojiyle arası iyi olmayan kişi de kullanabilmeli. Esnaf tarafında ses öncelikli, form en az.
- Müşteri araması çok hızlı ve kolay olmalı.
- **Doğrulanmış bilgi ile AI tahmini asla karışmaz.**
- Her etkileşim veri kalitesini artırır. Başlangıçta ücretsiz.
- AI chatbot değil, çekirdek işlevleri yapan teknoloji olarak kullanılır. Gereksiz özellik yok.

## 3. Modüller (tek ortak veri altyapısı)

Search (müşteri arama) · Business (esnaf) · Scan (görsel tanıma) · Voice (ses) · Verified (doğrulama) · Adaptive (geri bildirim ve veri) · Recommendation (sıralama) · Perspective (gelecek: premium içgörü) · Promote (gelecek: sponsorlu) · Connect (gelecek: API/MCP).

## 4. Müşteri: Vision Search

- Arama yöntemleri: metin, kamera, galeri, ses, marka/model numarası, "adını bilmiyorum, şu işe yarıyor".
- AI çıkarımı: ad, kategori, marka, model, teknik özellik, boyut/varyant, alternatif adlar, muadiller, **tanıma güveni**. Eksikse kısa bir doğrulama sorusu sorar. **Uydurmaz.**
- Sonuç kartında: dükkan adı ve görseli, konum, uzaklık, bulunabilirlik durumu, son doğrulama tarihi, fiyat (varsa), açık/kapalı, yol tarifi, iletişim, **neden önerildi**. Liste ve harita görünümü.

## 5. Bulunabilirlik durumları

`verified_current` güncel doğrulandı · `customer_reported` müşteri bildirdi (tarihli, garanti değil) · `catalog_listed` katalogda, stok bilinmiyor · `ai_likely` AI tahmini · `stale` eskimiş · `unavailable` yok bildirildi.
Doğrulanmamış bilgi kesin stok gibi gösterilmez. Bulunabilirlik ile tanıma güveni ayrı kavramlardır.

## 6. Esnaf: Vision Business

Dükkan bilgisi, ürün ekleme, fotoğrafla tarama, sesli kayıt, gelen talepler, müşteriyle iletişim, bulunabilirlik güncelleme, Vision'ın sağladığı değeri görme.
Büyük ve net aksiyonlar. Küçük yazı, yoğun tablo, karmaşık grafik ve derin menü yok.

## 7. Sesli kurulum

AI sırayla sorar: dükkan adı → konum → ne satıyorsun → uzmanlık/markalar → çalışma saatleri → iletişim → "fotoğrafla ürün eklemek ister misin?".
Konuşma metne çevrilir ve yapılandırılır. Eksikse tekrar sorar, kaydetmeden önce onaylatır. Konum otomatik alınır ya da haritadan seçilir. AI'nın çıkardığı kategori ve anahtar kelimeler esnafa sade biçimde gösterilir. Her adımın elle yapılabilen bir alternatifi var.

## 8. Vision Scan

Tek ürün fotoğrafı, raf fotoğrafı (çoklu tespit), barkod, ses, manuel; ileride fatura ya da liste yükleme.
Her ürün için: ad, kategori, marka/model, özellikler, görsel, tanıma güveni, dükkan bağlantısı, fiyat, son doğrulama. Esnaf onaylar, düzenler ya da siler. Belirsiz ürün kesin kimliğe dönüştürülmez. Aynı ürün ortak kayda eşlenir (tekrar yok). **Ürün kimliği ile dükkan stoğu ayrı tutulur.**

## 9. Vision Adaptive

Arama olayları kaydedilir: sorgu, zaman, yaklaşık bölge, önerilenler, sıralama, seçilen dükkan, yol tarifi ya da iletişim, ziyaret sonrası sonuç.
Ziyaret sonrası soru: **"Aradığınız ürünü bulabildiniz mi?"** 1 Evet / 0 Hayır / atla. Hayır gerekçesi: tükenmiş, satmıyor, farklı ürün, kapalı, diğer.
Olumlu cevap eşleşmeyi güçlendirir. Olumsuz cevap, gerekçesine göre stoğu, eşleşmeyi ya da dükkan bilgisinin güvenini düşürür. Tek olumsuz cevap kayıtları silmez. Geçmiş gözlemler korunur, yeni gözlem zaman damgasıyla eklenir. Geri bildirim gerçek bir arama oturumuna bağlıdır (spam koruması).

## 10. Talep odaklı büyüme

Doğrulanmış sonuç yoksa: ürünü tanımla → satma ihtimali olan dükkanları bul → bildirim almayı kabul edenlere talep gönder → cevabı al → müşteriye ilet → doğrulamayı kaydet → sonraki aramada kullan.
Esnafa giden bildirim: "Yakınınızda bir müşteri 608ZZ rulman arıyor. Sizde var mı?" Cevaplar: Var / Şu an yok / Satmıyorum / Sonra / Sesli cevap.

## 11. Öneri motoru

Faktörler: kimlik eşleşmesi, teknik uyum, güncel stok, mesafe, doğrulama tazeliği, geçmiş eşleşmeler, geri bildirim, cevap oranı, açık olma, başarılı ziyaretler.
Başlangıçta açıklanabilir ağırlıklı puan, ileride Learning-to-Rank. Puan olasılık gibi sunulmaz. Neden önerildiği kısaca söylenir.

## 12. Mesajlaşma

Yazılı, sesli ve fotoğraflı mesaj; "var mı?" sorusu; hızlı cevaplar; talep bildirimleri. Esnaf tarafında ses öncelikli.
"Elimde beş tane var, tanesi 150 lira" cümlesinden miktar ve fiyat önerisi çıkarılır, **onaysız kayda geçmez**. Spam yok.

## 13. Veritabanı

İlişkisel ve modüler; detay `docs/CHATGPT_DATABASE_BRIEF.md`. Her kayıtta zaman damgası, kaynak ve doğrulama durumu bulunur. Embedding (pgvector) ve coğrafi sorgu (PostGIS) desteklenir.

## 14–17. Gelecek (MVP'de değil)

- **Perspective:** bölgesel talep, karşılanmayan ihtiyaç, kaçan satış ve tedarik önerisi (sesli rapor). Veri azsa kesin tahmin yapılmaz. MVP'de yalnızca konsept ve temel analiz.
- **Büyüme:** önce tek bölgede yoğunlaşma (Ankara OSTİM, Tahtakale, Perşembe Pazarı, sanayi siteleri). Başlangıçta ücretsiz. Gelir: Perspective, Promote (sponsorlu içerik açıkça etiketlenir, doğrulamayı etkilemez), API, AI platformlarına veri.
- **Connect (API/MCP):** identify_product, search_local_products, get_product_details, get_verified_stock, find_nearby_businesses, find_alternative_products, request_availability, get_business_details, get_regional_demand, reserve_product. Şemalar buna hazır olur; entegrasyon yokken varmış gibi gösterilmez.
- **Kapsam dışı:** ödeme, kurye, tam e-ticaret, depo, muhasebe, ERP/CRM, lojistik.

## 18. Tasarım

Premium, özgün, minimalist. Hazır dashboard şablonu, gereksiz gradient, glow ve animasyon yok. Mobil öncelikli, erişilebilir, Türkçe (çoklu dile hazır).
Müşteri: aramaya odaklı ana ekran, belirgin kamera ve mikrofon, net durumlar, kolay yol tarifi ve iletişim, basit geri bildirim.
Esnaf: büyük butonlar, ses öncelikli, en az form, okunaklı yazı, birkaç adımda ürün ekleme, talebe tek dokunuşla cevap, teknik terim yok.
**Metin kuralı: en az kelime, en çok anlam.**

## 19. Teknik

Uygulama Expo (React Native) + TypeScript; Supabase (Auth, Postgres, Storage, Realtime, Edge Functions); pgvector, PostGIS. AI çağrıları ayrı servis katmanında. İstemcide anahtar yok. RLS, rol bazlı yetki, girdi doğrulama, rate limit, güvenli yükleme. Konum ve iletişim verisi yalnızca gerektiği kadar tutulur.

## 20. MVP önceliği

1 hesaplar · 2 sesli kurulum · 3 fotoğrafla tanıma · 4 esnaf onayı · 5 gerçek DB kaydı · 6 fotoğraf ve metinle arama · 7 konumsal eşleştirme · 8 doğrulanmış ve tahmini ayrımı · 9 akıllı sıralama · 10 talep gönderme · 11 1/0 geri bildirim · 12 geri bildirimin sonraki aramayı gerçekten etkilemesi · 13 yazılı ve sesli iletişim · 14 Perspective konsepti.
**Kapalı döngü çalışmalı.** Statik mockup yok. Sentetik veri açıkça işaretli.

## 21. Metrikler

Başarılı arama oranı, başarılı ziyaret oranı, güncel doğrulama oranı, bölgesel kapsama, esnaf cevap oranı, ürün bulma süresi, yönlendirilen nitelikli müşteri, karşılanmayan talep, tekrar kullanım, esnafa sağlanan zaman ve gelir. **Ana metrik: müşteri ürünü fiziksel dünyada buldu mu?**
