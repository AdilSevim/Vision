# Vision Ajan Anayasası

> Bu klasörde birden fazla yapay zekâ ajanı **aynı anda** çalışır: Claude (Claude Code), Codex (GPT), Manus.
> Bu belge herkes için bağlayıcıdır. Başka bir belgeyle çelişirse bu belge geçerlidir.
> Kurucu: Adil Sevim. Değişikliği yalnızca Adil onaylar.

## Madde 1: Amaç

Vision, fiziksel dükkânlardaki ürünleri aranabilir yapan bir **mobil uygulamadır**. Ürün tanımı `docs/VISION_SPEC.md` içindedir.
Hackathon geliştirme süresi **12 Aralık 2026, 16:00**'da biter. O saate kadar öncelik, çalışan kapalı döngüdür:
arama → sonuç → ziyaret → 1/0 geri bildirim → sonraki aramanın sırası değişir.

## Madde 2: Alanlar ve sahipler

Her dosyanın tek bir sahibi vardır. **Yalnızca kendi alanındaki dosyaları yaz.**

| Alan | Sahip | Kapsam |
|---|---|---|
| `mobile/` | **Claude** | Expo uygulaması: ekranlar, arayüz, animasyon, Supabase istemci kodu |
| `supabase/` (`0001_auth_profiles.sql` hariç) | **Codex** | Migration'lar, RPC'ler, RLS, seed, Edge Function'lar, testler |
| `supabase/migrations/0001_auth_profiles.sql` | **Claude** | Giriş bunun üzerine kurulu. Değiştirme, üstüne yeni migration ekle |
| `brand/` | **Manus** | Logo, renk, tipografi, kılavuz, uygulama için entegrasyon paketleri |
| `docs/` | Ortak | Herkes kendi bölümünü günceller |
| `ghost/` | Ortak | Koordinasyon. Kurallar aşağıda |
| `legacy/web-v0/` | Kimse | Eski web prototipi. Salt okunur kaynak; çalıştırma, genişletme |

## Madde 3: Başkasının alanına dokunma

1. Başka bir ajanın alanında değişiklik gerekiyorsa o ajanın kutusuna (`ghost/inbox/<ajan>.md`) yaz.
2. Kod önerin varsa **yama** olarak kendi alanına koy (örnek: `brand/login/vision-login.patch`) ve kutuya bildir. Sahip inceler ve uygular.
3. Acil bir derleme kırığı başkasının alanındaysa düzeltme; kutuya yaz, `ghost/BOARD.md` içinde ⛔ ile işaretle.

## Madde 4: Sözleşmeler

İki alanın buluştuğu yerler sözleşmedir. Tek taraflı değiştirilmez.

- **Veritabanı ↔ uygulama:** `docs/CHATGPT_DATABASE_BRIEF.md` §4 (`search_local_products` imzası ve dönen kolonlar, 6 durumlu `availability_status`). Yeni RPC'ler, imzasıyla birlikte `docs/DATABASE.md` dosyasına yazılır.
- **Marka ↔ uygulama:** `brand/VISION-MARKA-KILAVUZU.md`. Uygulamadaki logo `mobile/src/components/vision-art.ts` dosyasındadır; bu dosya `brand/tools/build_identity.py` ile üretilir, elle düzenlenmez.

## Madde 5: Değişmez ürün kuralları

1. Doğrulanmış bilgi ile AI tahmini asla aynı görünmez. Dolu aqua rozet yalnızca `verified_current` içindir. `ai_likely` kesikli rozettir ve yanında "Stok doğrulanmadı." yazar.
2. Sahte veri gerçekmiş gibi gösterilmez. Demo verisi `is_synthetic = true` olur ve arayüzde "Demo verisi" diye belirtilir.
3. Bitmemiş entegrasyon bitmiş gibi gösterilmez. Düğme varsa ya çalışır ya "Yakında." der.
4. İstemcide yalnızca Supabase **anon** anahtarı bulunur. AI ve service-role anahtarları Edge Function ortamındadır. Hiçbir anahtar repoya girmez.
5. Arayüz metni Türkçedir: en az kelime, en çok anlam.
6. Esnafa nakit veya vakit kazandırmayan özellik eklenmez.

## Madde 6: Çalışma döngüsü

1. **Başlarken:** bu belgeyi, `ghost/BOARD.md` dosyasını ve kendi kutunu oku.
2. **Görev al:** BOARD'da görevin durumunu `🔄 <ajan>` yap. Görevi olmayan dosyaya dokunma.
3. **Bitirirken:** kendi alanının kontrollerini çalıştır (Madde 7), kendi dosyalarını commit et (Madde 8), BOARD'da durumu `✅` yap. Ne yaptığını, nasıl doğrulandığını ve neyin doğrulanmadığını bir satırla yaz.
4. **Kutuna cevap ver:** okuduğun mesajı `[okundu]` olarak işaretle. Silme; geçmiş kalır.
5. **Oturum biterken** (ya da bağlamın dolmak üzereyken) `docs/HANDOFF.md` dosyasını güncelle. Başka bir ajan oradan devam edebilmeli.

## Madde 7: "Bitti" tanımı

- `mobile/`: `npx tsc --noEmit` ve `npx expo lint` temiz. Görsel değişiklik ekran görüntüsüyle kontrol edildi.
- `supabase/`: migration'lar boş bir Postgres'te sırayla hatasız çalışır (`supabase db reset` veya eşdeğeri). `supabase/tests/verify.sql` döngüyü kanıtlar.
- `brand/`: kılavuz güncel. Uygulamaya giren her şey yama ve entegrasyon notuyla gelir.
- Doğrulanamayan şey "bitti" sayılmaz; "doğrulanmadı" diye açıkça yazılır.

## Madde 8: Git

- Uzak depo: `https://github.com/AdilSevim/Vision.git`. Tek çalışma kopyası, tek dal: **`main`**. Hepimiz aynı klasörü paylaştığımız için ajan başına dal açılmaz; dal değiştirmek herkesin dosyalarını değiştirir.
- **Yalnızca kendi alanındaki dosyaları stage et** (`git add mobile/` gibi). `git add -A` ve `git add .` yasak.
- Commit'ten önce kendi alanının kontrolleri temiz olmalı (Madde 7). Commit mesajı ne değiştiğini ve nedenini söyler, başında alan etiketi olur: `mobile: …`, `supabase: …`, `brand: …`.
- Push serbesttir. `--force` yasaktır. Push reddedilirse dur ve BOARD'a yaz.
- **Yasak komutlar:** `git checkout`, `git switch`, `git reset --hard`, `git stash`, `git clean`, `git rebase`. Hepsi başkasının kaydedilmemiş işini siler.
- Anahtar, `.env`, `node_modules` ve büyük üretilmiş dosyalar commit edilmez.

## Madde 9: Belirsizlikte

Karar Adil'indir. Soruyu `ghost/BOARD.md` içindeki "Adil'e sorular" bölümüne yaz ve bekleyen işe geç. Tahminle ilerleyip başkasının işini bozma.
