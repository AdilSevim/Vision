<div align="center">

# Vision

**Fiziksel dünyayı aranabilir yapıyoruz.**
<br>
*Making the physical world searchable.*

Yakınındaki dükkânda aradığın ürün var mı? Vision söyler. Bilmiyorsa uydurmaz, esnafa sorar.

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-171717?logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.88-171717?logo=react&logoColor=white)](https://reactnative.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20PostGIS-171717?logo=supabase&logoColor=3ECF8E)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-171717?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![COSMOPOL Hackathon 2026](https://img.shields.io/badge/COSMOPOL-Hackathon%202026-FF8A38)](#)

</div>

---

## Sorun

Mahalledeki hırdavatçıda `608ZZ` rulman var mı? Bunu öğrenmenin tek yolu bugün hâlâ dükkân dükkân gezmek ya da telefon etmek.
Küçük esnafın ürünleri internette yok, çünkü e-ticaret paneli, stok yazılımı ve form doldurmak esnafa iş yükü.

## Çözüm

Vision tek uygulamada iki tarafı buluşturur:

| | Müşteri | Esnaf |
|---|---|---|
| **Ne yapar** | Ürünü yazar, fotoğrafını çeker ya da söyler | Konuşarak ya da fotoğrafla ürün ekler |
| **Ne alır** | Hangi dükkânda olduğu, ne kadar uzakta, bilginin ne kadar güvenilir olduğu | Yakındaki gerçek müşteri talepleri, form doldurmadan |
| **Süre** | Saniyeler | Tek dokunuş: **Var / Şu an yok / Satmıyorum** |

Her arama, her cevap ve her "buldun mu?" geri bildirimi veritabanını biraz daha doğru yapar.

---

## Canlı demo

Android APK, bulut Supabase (Frankfurt) üzerinde çalışır. Demo dükkânlar `is_synthetic = true` olarak işaretlidir ve uygulamada «Demo verisi» etiketiyle görünür.

---

## Neden farklı

### 1. Doğrulanmış bilgi ile AI tahmini asla karışmaz

Her sonuç altı durumdan biriyle gösterilir. Yalnızca doğrulanmış olan dolu rozet alır, yalnızca AI tahmini kesikli çizgiyle çizilir.

| Durum | Anlamı |
|---|---|
| `verified_current` | Esnaf yakın zamanda doğruladı |
| `customer_reported` | Bir müşteri bildirdi, tarihli, garanti değil |
| `catalog_listed` | Dükkânın kataloğunda, stok bilinmiyor |
| `ai_likely` | AI tahmini: bu dükkân muhtemelen satar |
| `stale` | Bilgi eskidi |
| `unavailable` | Yok bildirildi |

### 2. Bilmiyorsa sorar: talep döngüsü

```mermaid
flowchart LR
    A[Müşteri arar] --> B{Doğrulanmış<br>sonuç var mı?}
    B -- Evet --> C[Dükkânı gösterir]
    B -- Hayır --> D[Muhtemel dükkânları bulur]
    D --> E[Esnafa sorar:<br>'Sizde var mı?']
    E --> F[Var / Şu an yok / Satmıyorum]
    F --> G[Müşteriye iletir]
    F --> H[(Doğrulama kaydı)]
    H --> A
```

### 3. Esnafa iş yükü yok

- **Sesli kurulum:** dükkân adı, ne sattığı, çalışma saatleri. Konuşur, AI yapılandırır, esnaf onaylar.
- **Fotoğrafla ekleme:** raf ya da ürün fotoğrafı, AI ürünü tanır, esnaf onaylar.
- **İlk adımlar listesi:** ilk ürün, ilk talep cevabı. Esnaf neyin değer ürettiğini görür.

### 4. Benimseme sistemi

İlk açılış ipuçları, rozet açıklaması, rol bazlı yardım ekranı, "Bize yaz" destek kutusu, müşteri için "Sorduklarım" takibi ve anonim kullanım hunisi (`adoption_funnel`). Hepsi sunucu tarafında sınırlı: günde en fazla 300 olay, 10 destek mesajı.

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
| Veri | Supabase Postgres, PostGIS (uzaklık), pg_trgm (model numarası eşleme), Row Level Security |
| İş mantığı | `security definer` RPC'ler, `search_path = ''`, her yazma işlemi oturum ve hız sınırıyla |
| AI | Supabase Edge Functions (Deno) → OpenAI. AI anahtarı uygulamaya hiç girmez |
| Arama | Model numarası normalizasyonu (`6204-2RS` ≈ `6204 2RS`, `M8×30` ≈ `M8x30`), kademeli eşleme, uzaklık ve güvene göre sıralama |

### Veritabanı

`supabase/migrations/` dosya sırasıyla uygulanır:

| Migration | İçerik |
|---|---|
| `0001`–`0004` | Profiller, uzantılar, katalog, dükkân, stok ve olaylar |
| `0005`–`0007` | Geri bildirim, talepler, mesajlaşma tabloları ve RPC'leri |
| `0008`–`0009` | Esnaf RPC'leri ve RLS politikaları |
| `0010`–`0011` | Model numarası eşleme ve kademeli arama |
| `0012` | Benimseme: olaylar, destek, ilerleme, "Sorduklarım" |
| `0013` | Müşteri ↔ esnaf mesajlaşma |
| `0014` | Demo bayrağının yalnızca dükkândan okunması |

---

## Çalıştırma

### Gerekenler

Node 20+, Docker (yerel Supabase için) ya da bir Supabase bulut projesi.

### 1. Backend

```bash
# Bulut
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

### 3. APK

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

---

## İlkeler

- **Uydurma yok.** Bilinmeyen bilgi "bilinmiyor" olarak gösterilir.
- **Sahte veri gerçek gibi görünmez.** Demo kayıtlar `is_synthetic = true`.
- **Bitmemiş entegrasyon çalışıyor gibi sunulmaz.** "Yakında." yazar.
- **Anahtarlar:** uygulamada yalnızca Supabase anon key. AI ve servis anahtarları Edge Functions'ta.
- **Metin:** en az kelime, en çok anlam.

## Proje yapısı

```
mobile/              Expo uygulaması (ürünün kendisi)
  src/app/           ekranlar (expo-router)
  src/components/    arayüz bileşenleri
  src/lib/           Supabase istemcisi, arama, mesajlaşma, benimseme
  src/i18n/tr.ts     tüm arayüz metinleri
supabase/
  migrations/        şema, RLS, RPC'ler
  functions/         Edge Functions (AI)
scripts/             APK ve bulut kurulum betikleri
docs/                ürün tanımı, veritabanı notları, ekran görüntüleri
```

## Ekip

COSMOPOL Hackathon 2026 için geliştirildi.
Ürün ve yön: **Adil Sevim**. Uygulama, veritabanı ve marka, insan ve yapay zekâ ajanlarının birlikte çalıştığı bir düzende üretildi.
