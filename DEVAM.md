# DEVAM: Claude'un tokeni biterse buradan devam et

Son güncelleme: 2026-12-12 08:40 · Teslim: **16:00** · Repo: github.com/AdilSevim/Vision (main)

## Durum (çalışıyor ve GitHub'da)

- Mobil uygulama (Expo): beyaz Android tasarımı, arama (yazı, foto, ses), sonuç paneli, telefonla ara, **mesajlaşma**,
  «Var mı? Sor» + **Sorduklarım**, esnaf: sesle/fotoyla ürün ekle, talepler, **İlk adımlar**, Yardım + Bize yaz.
- Veritabanı: `supabase/migrations/0001–0014` + `seed.sql`. Yerel Supabase'de temiz kurulum ve `supabase/tests/verify.sql` geçti.
- AI: `supabase/functions/` (identify-product, extract-offer, transcribe). OpenAI anahtarı **yalnız**
  `supabase/functions/.env` içinde (gitignore'da). Asla commit'leme, sohbete yapıştırma.

## 2026-12-12 ~15:55: BULUT HAZIR (Claude)

- Supabase projesi **Vision**, ref `uvwkhsmpvyvdnewuavuc`, URL `https://uvwkhsmpvyvdnewuavuc.supabase.co` (ChatHkn org, Frankfurt, ücretsiz).
  Yer açmak için «Kariyer zirve» projesi Adil'in onayıyla **duraklatıldı** (veri duruyor, panelden Restore).
- Şema 0001–0014 + seed MCP ile yüklendi. 0010/0011'in ara arama fonksiyonu atlandı, son hali (0014) yüklendi;
  sonuç aynı. Bulutta test: «6204 rulman» ve «M8 cıvata» ilk sırada doğru ürün.
- Edge Function'lar yüklendi: identify-product, extract-offer, transcribe (verify_jwt açık).
- APK bu URL ve anon anahtarla derleniyor: `.\scripts\build-apk.ps1 -SupabaseUrl https://uvwkhsmpvyvdnewuavuc.supabase.co -AnonKey <anon>`
  (anon: Supabase > Project Settings > API). Çıktı Masaüstü\Vision.apk.
- **Adil'in 2 dakikalık işi (panelde):**
  1. Edge Functions > Secrets: `OPENAI_API_KEY` ekle (değer `supabase/functions/.env` içinde). Olmadan foto/ses tanıma «Yapay zekâ servisi hazır değil» der; yazıyla arama çalışır.
  2. Authentication > Sign In / Providers > Email: **Confirm email kapalı**.

## Kalan 3 adım (sırayla)

### 1. Bulut Supabase (Adil, 5 dk)
1. supabase.com, ardından **New project** (Frankfurt). DB şifresini not al.
2. PowerShell, repo kökünde:
   ```powershell
   npx supabase login
   $env:SUPABASE_DB_PASSWORD = 'DB-ŞİFRESİ'
   .\scripts\deploy-cloud.ps1 -ProjectRef PROJE-REF     # https://PROJE-REF.supabase.co
   ```
3. Supabase: Authentication > Sign In / Providers > Email bölümünde **Confirm email: kapalı**.

### 2. APK (10–20 dk derleme)
```powershell
.\scripts\build-apk.ps1 -SupabaseUrl https://PROJE-REF.supabase.co -AnonKey ANON-ANAHTAR
```
Anon anahtar: Supabase > Project Settings > API > `anon public`. Çıktı: **Masaüstü\Vision.apk**.
Telefona kopyala, aç, «bilinmeyen kaynaklara izin ver». İki telefona da kur.
Derleme `C:\m`'de yapılır (C++ ara dosyaları `C:\t`). Windows'un 260 karakter yol sınırı yüzünden kısa tutuldu.
`mobile/android` git'te yok (prebuild üretir). Elle iki yama var, prebuild yeniden çalışırsa tekrar ekle:
`app/build.gradle` → `android {` altına `externalNativeBuild { cmake { buildStagingDirectory = file('C:/t') } }`;
`app/src/main/AndroidManifest.xml` → `<application` içine `android:usesCleartextTraffic="true"` (yalnız http/yerel ağ sürümü için).
Hata olursa hata metnini bir ajana ver.

### 2b. Bulut yoksa: Wi-Fi APK
Telefonlar PC ile aynı Wi-Fi'de, PC açık ve Docker çalışıyor olmalı. URL: `http://<PC Wi-Fi IP>:55321`, anahtar: `mobile/.env.local` içindeki anon.

### 2c. Yedek: Expo Go (APK gerekmez, 2 dk)
Telefonlara Play Store'dan **Expo Go** kur. PC'de (`mobile/` klasöründe, Git Bash):
```bash
K=$(grep '^EXPO_PUBLIC_SUPABASE_ANON_KEY=' .env.local | cut -d= -f2-)
EXPO_PUBLIC_SUPABASE_URL=http://<PC-IP>:55321 EXPO_PUBLIC_SUPABASE_ANON_KEY="$K" REACT_NATIVE_PACKAGER_HOSTNAME=<PC-IP> npx expo start --lan --port 8081
```
Expo Go'da QR'ı tara ya da «Enter URL manually»: `exp://<PC-IP>:8081`. Masaüstünde `Vision-ExpoGo-QR.png` hazır
(IP 172.26.124.105 için). Bulut Supabase varsa URL'yi bulut adresiyle değiştir.

### 3. Demo (iki telefon)
- Telefon A: **esnaf** hesabı aç, «Dükkânını ekle» (konum izni ver), «Sesle ürün ekle»: «6204 rulman, 4 tane, 180 lira».
- Telefon B: **müşteri** hesabı, «6204 rulman» ara. Esnafın ürünü «Doğrulandı» ve ilk sırada görünür. Ayrıntıya gir, «Mesaj» yaz.
- A: Mesajlar'dan yanıtla. B: başka ürün için «Var mı? Sor». A: «Gelen talepler»de «Var». B: «Sorduklarım»da Var ve Yol tarifi.
- Senaryo ve sunum: Manus (`ghost/inbox/manus.md`, M2/M3/M4, `brand/pitch/`).

## Başka ajana verilecek hazır komut

> Vision repo'sundasın (`C:\Users\adils\OneDrive\Belgeler\Vision`). Önce `AGENTS.md`, `ghost/ANAYASA.md`, `DEVAM.md`,
> `docs/HANDOFF.md` oku. DEVAM.md'deki «Kalan 3 adım»dan bitmemiş olanı yap. Kurallar: OpenAI anahtarı ve DB şifresi
> asla commit'lenmez. Uygulamada yalnız anon anahtar olur. Commit'ten önce `cd mobile; npx tsc --noEmit; npx expo lint`.
> Yalnız kendi dosyalarını stage'le, force push yok. Bitince DEVAM.md ve docs/HANDOFF.md'yi güncelle.

## Bilinen küçük açıklar (demo'yu engellemez)
- Web'de sayfa yenilenince derin bağlantı ana ekrana döner (telefonda yok).
- Mesajlar 4 sn'de bir yenilenir (anlık bildirim yok). Push bildirim: Yakında.
- Codex'in kotası 15:32'de açılıyor. DB işleri şimdilik Claude/başka ajan tarafında.
