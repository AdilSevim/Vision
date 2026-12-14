<div align="center">

<img src="docs/assets/hero.png" alt="Vision: Fiziksel dünyayı aranabilir yapıyoruz." width="100%">

**Yakınındaki dükkânda aradığın ürün var mı? Vision söyler. Bilmiyorsa uydurmaz, esnafa sorar.**

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-0B1630?logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.88-0B1630?logo=react&logoColor=61DAFB)](https://reactnative.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20PostGIS-0B1630?logo=supabase&logoColor=3ECF8E)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-0B1630?logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org)
[![COSMOPOL Hackathon 2026](https://img.shields.io/badge/COSMOPOL-Hackathon%202026-FF8A38)](#ekip)

[English](README.md) · **Türkçe**

</div>

<br>

<div align="center">

https://github.com/user-attachments/assets/1c6a5782-b5e4-4106-af29-058a4d94ec60

<sub>Tanıtım filmi, 1:56 · <a href="https://youtu.be/wNGY88Ws-bw">YouTube'da izle</a> · <a href="docs/assets/vision-film-tr.mp4">İndir</a></sub>

</div>

---

## Sorun

Mahalledeki hırdavatçıda `608ZZ` rulman var mı? Bunu öğrenmenin yolu bugün hâlâ dükkân dükkân gezmek ya da tek tek telefon etmek.

Küçük esnafın rafı internette yok. E-ticaret paneli, stok yazılımı ve form doldurmak esnafa iş yükü demek.

## Çözüm

Vision müşteriyle esnafı tek uygulamada buluşturur ve aradaki bilgiyi her etkileşimle daha doğru hâle getirir.

<div align="center">
<img src="docs/assets/showcase.png" alt="Vision ekranları: yazarak arama, fotoğrafla arama, güven rozetleri ve dükkân detayı" width="100%">
</div>

| | Müşteri | Esnaf |
|---|---|---|
| **Ne yapar** | Ürünü yazar, fotoğrafını çeker ya da söyler | Konuşarak ya da fotoğrafla ürün ekler |
| **Ne alır** | Ürün hangi dükkânda, ne kadar uzakta ve bu bilgi ne kadar güvenilir | Yakındaki gerçek müşteri talepleri, form doldurmadan |
| **Ne kadar sürer** | Saniyeler | Tek dokunuş: **Var / Şu an yok / Satmıyorum** |

---

## Neden farklı

### 1. Doğrulanmış bilgi ile tahmin asla karışmaz

Her sonuç altı durumdan biriyle gösterilir. Dolu rozeti yalnızca doğrulanmış bilgi alır. Yapay zekâ tahmini kesikli çerçeveyle ve «Stok doğrulanmadı.» notuyla görünür.

<table>
<tr>
<td width="34%"><img src="docs/assets/screens/05-rozetler.png" alt="Müşteri bildirdi ve Olası rozetleri"></td>
<td>

| Durum | Anlamı |
|---|---|
| `verified_current` | Esnaf yakın zamanda doğruladı |
| `customer_reported` | Bir müşteri bildirdi; tarihli, garanti değil |
| `catalog_listed` | Dükkânın kataloğunda, stok bilinmiyor |
| `ai_likely` | Yapay zekâ tahmini: bu dükkân muhtemelen satar |
| `stale` | Bilgi eskidi |
| `unavailable` | Yok bildirildi |

Her kartta **«Neden bu sırada?»** sorusunun cevabı da yazar: kim doğruladı, ne zaman, ne kadar uzakta, model kodu eşleşti mi.

</td>
</tr>
</table>

### 2. Bilmiyorsa sorar: talep döngüsü

Doğrulanmış sonuç yoksa Vision tahmin etmekle yetinmez. Müşterinin sorusu yakındaki dükkâna talep olarak düşer, esnaf tek dokunuşla cevaplar, cevap müşteriye geri döner. Daha yola çıkmadan.

<div align="center">
<img src="docs/assets/talep-dongusu.gif" alt="Müşteri «Var mı? Sor» der, esnaf «Var» diye cevaplar, cevap Sorduklarım ekranına düşer" width="88%">
<br><sub>Tanıtım filminden: müşteri soruyor, esnaf cevaplıyor.</sub>
</div>

```mermaid
flowchart LR
    A[Müşteri arar] --> B{Doğrulanmış<br>sonuç var mı?}
    B -- Evet --> C[Dükkânı gösterir]
    B -- Hayır --> D[Muhtemel dükkânları bulur]
    D --> E[Esnafa sorar:<br>'Sende var mı?']
    E --> F[Var / Şu an yok / Satmıyorum]
    F --> G[Müşteriye iletir]
    F --> H[(Doğrulama kaydı)]
    H --> A
```

### 3. Esnafa iş yükü yok

<table>
<tr>
<td width="34%"><img src="docs/assets/screens/07-esnaf-dukkanim.png" alt="Esnaf ana ekranı: İlk adımlar, Sesle ürün ekle, Fotoğrafla ekle"></td>
<td>

- **Sesle ekleme:** «6204 rulman, 4 tane, 180 lira» der. Yapay zekâ ürünü, adedi ve fiyatı ayırır, esnaf onaylar.
- **Fotoğrafla ekleme:** Ürünün ya da rafın fotoğrafını çeker. Yapay zekâ ürünü tanır, esnaf onaylar.
- **Sesli kurulum:** Dükkân adı, ne sattığı, çalışma saatleri. Konuşur, yapay zekâ yapılandırır.
- **İlk adımlar:** İlk ürün, ilk talep cevabı. Esnaf neyin değer ürettiğini görür.
- **Gelen talepler:** Yakında bir müşteri arıyor. Tek dokunuşla cevap.

</td>
</tr>
</table>

### 4. Benimseme sistemi

İlk açılış ipuçları, rozet açıklaması, role göre yardım ekranı, «Bize yaz» destek kutusu, müşteri için «Sorduklarım» takibi ve anonim kullanım hunisi (`adoption_funnel`). Hepsi sunucu tarafında sınırlı: kullanıcı başına günde en fazla 300 olay ve 10 destek mesajı.

---

## Ekranlar

<table>
<tr>
<td align="center" width="25%"><img src="docs/assets/screens/01-hosgeldin.png" alt="Hoş geldin ekranı"><br><sub><b>Hoş geldin</b></sub></td>
<td align="center" width="25%"><img src="docs/assets/screens/02-ana-ekran.png" alt="Ana ekran"><br><sub><b>Yaz, çek ya da söyle</b></sub></td>
<td align="center" width="25%"><img src="docs/assets/screens/03-arama.png" alt="608ZZ rulman arama sonuçları"><br><sub><b>Model koduyla arama</b></sub></td>
<td align="center" width="25%"><img src="docs/assets/screens/04-fotografla-arama.png" alt="Fotoğrafla arama sonucu"><br><sub><b>Fotoğrafla arama</b></sub></td>
</tr>
<tr>
<td align="center"><img src="docs/assets/screens/05-rozetler.png" alt="Güven rozetleri"><br><sub><b>Güven rozetleri</b></sub></td>
<td align="center"><img src="docs/assets/screens/06-dukkan-detayi.png" alt="Dükkân detayı"><br><sub><b>Yol tarifi, ara, mesaj</b></sub></td>
<td align="center"><img src="docs/assets/screens/07-esnaf-dukkanim.png" alt="Esnaf ekranı"><br><sub><b>Esnaf: Dükkânım</b></sub></td>
<td align="center" valign="middle"><sub>Ekranlar gerçek cihazdan alındı.<br>Uygulama arayüzü Türkçedir.<br><br>«Demo verisi» etiketli dükkânlar<br>örnek kayıtlardır.</sub></td>
</tr>
</table>

---

## Mimari

```mermaid
flowchart TB
    subgraph App["📱 Mobil uygulama (Expo + React Native)"]
        S[Müşteri: Ara / Bul / Git]
        B[Esnaf: Dükkânım / Talepler / Tara]
    end
    subgraph SB["Supabase"]
        AUTH[Auth]
        DB[(Postgres + PostGIS + pg_trgm<br>RLS, security definer RPC'ler)]
        EF[Edge Functions<br>identify-product · extract-offer · transcribe]
    end
    AI[OpenAI<br>görsel tanıma · yapılandırma · ses]
    App -- yalnızca anon key --> AUTH
    App -- RPC --> DB
    App -- JWT --> EF
    EF -- sunucu anahtarı --> AI
    EF --> DB
```

| Katman | Teknoloji |
|---|---|
| Mobil | Expo SDK 58, expo-router, TypeScript, React Compiler, expo-audio, expo-location, expo-image-picker |
| Veri | Supabase Postgres, PostGIS (uzaklık), pg_trgm (model kodu eşleme), Row Level Security |
| İş mantığı | `security definer` RPC'ler, `search_path = ''`, her yazma işlemi oturum ve hız sınırıyla |
| Yapay zekâ | Supabase Edge Functions (Deno) → OpenAI. Yapay zekâ anahtarı uygulamaya hiç girmez |
| Arama | Model kodu normalizasyonu (`6204-2RS` ≈ `6204 2RS`, `M8×30` ≈ `M8x30`), kademeli eşleme, uzaklık ve güvene göre sıralama |

### Veritabanı

`supabase/migrations/` dosya sırasıyla uygulanır:

| Migration | İçerik |
|---|---|
| `0001`–`0004` | Profiller, uzantılar, katalog, dükkân, stok ve olaylar |
| `0005`–`0007` | Geri bildirim, talepler, mesajlaşma tabloları ve RPC'leri |
| `0008`–`0009` | Esnaf RPC'leri ve RLS politikaları |
| `0010`–`0011` | Model kodu eşleme ve kademeli arama |
| `0012` | Benimseme: olaylar, destek, ilerleme, «Sorduklarım» |
| `0013` | Müşteri ↔ esnaf mesajlaşma |
| `0014` | Demo bayrağının yalnızca dükkândan okunması |

Ayrıntılar: [docs/DATABASE.md](docs/DATABASE.md)

---

## Çalıştırma

### Gerekenler

Node 20+, Docker (yerel Supabase için) ya da bir Supabase bulut projesi.

### 1. Backend

```bash
npx supabase login
npx supabase link --project-ref <proje-ref>
npx supabase db push --include-seed
npx supabase secrets set --env-file supabase/functions/.env   # OPENAI_API_KEY burada, git'e girmez
npx supabase functions deploy identify-product extract-offer transcribe
```

Windows'ta tek adım: `scripts/deploy-cloud.ps1`.

### 2. Uygulama

```bash
cd mobile
cp .env.example .env.local   # EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY
npm install
npx expo start               # Expo Go ile QR kodu okut
```

### 3. Android APK

```powershell
.\scripts\build-apk.ps1 -SupabaseUrl "https://<proje>.supabase.co" -AnonKey "<anon-key>"
# Çıktı: Desktop\Vision.apk  (arm64 telefonlar + x86_64 emülatör)
```

### Kontroller

```bash
cd mobile
npx tsc --noEmit
npx expo lint
```

Veritabanı testi: `supabase/tests/verify.sql`.

---

## İlkeler

- **Uydurma yok.** Bilinmeyen bilgi «bilinmiyor» olarak gösterilir.
- **Sahte veri gerçek gibi görünmez.** Demo kayıtlar `is_synthetic = true` ile işaretlidir ve uygulamada «Demo verisi» etiketiyle görünür.
- **Bitmemiş özellik çalışıyor gibi sunulmaz.** «Yakında.» yazar.
- **Anahtarlar:** Uygulamada yalnızca Supabase anon key bulunur. Yapay zekâ ve servis anahtarları Edge Functions'ta kalır.
- **Metin:** En az kelime, en çok anlam.

## Proje yapısı

```
mobile/              Expo uygulaması (ürünün kendisi)
  src/app/           ekranlar (expo-router)
  src/components/    arayüz bileşenleri
  src/lib/           Supabase istemcisi, arama, mesajlaşma, benimseme
  src/i18n/tr.ts     tüm arayüz metinleri
supabase/
  migrations/        şema, RLS, RPC'ler
  functions/         Edge Functions (yapay zekâ)
  tests/             veritabanı doğrulama betiği
scripts/             APK ve bulut kurulum betikleri
docs/                ürün tanımı, veritabanı, tasarım ve süreç notları
legacy/web-v0/       ilk web prototipi (arşiv)
```

Belgelerin rehberi (İngilizce): [docs/README.md](docs/README.md)

## Yol haritası

- **Harita her etkileşimle doğrulanır:** her arama, her cevap ve her «Buldun mu?» geri bildirimi veriyi biraz daha doğru yapar.
- **Sırada:** esnafın rafını yapay zekâ aramalarında da görünür kılmak (API / MCP).

## Ekip

COSMOPOL Hackathon 2026 için geliştirildi.

Ürün ve yön: **Adil Sevim**. Uygulama, veritabanı ve marka, insan ve yapay zekâ ajanlarının birlikte çalıştığı bir düzende üretildi. Bu düzenin kuralları [AGENTS.md](AGENTS.md) ve [ghost/](ghost/) klasöründe.
