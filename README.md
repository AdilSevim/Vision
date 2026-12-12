# Vision

**Fiziksel dünyayı aranabilir yapıyoruz.** Yakındaki dükkanlarda ürün bulmak için bir mobil uygulama ve onu besleyen yerel ticaret veri altyapısı.

- `mobile/`: Expo (React Native) uygulaması
- `supabase/`: veritabanı migration'ları
- `docs/`: ürün tanımı, devir notu, veritabanı brifi
- `brand/`: logo kaynakları

## Çalıştırma

### 1. Supabase

1. [supabase.com](https://supabase.com) üzerinde yeni bir proje aç (bölge: Frankfurt `eu-central-1`).
2. **SQL Editor**'da `supabase/migrations/` altındaki dosyaları sırayla çalıştır (şimdilik yalnızca `0001_auth_profiles.sql`).
3. Hackathon demosu için isteğe bağlı: **Authentication → Providers → Email → Confirm email** ayarını kapat. Açık kalırsa kayıttan sonra e-posta doğrulaması gerekir; uygulama bunu kullanıcıya söyler.

### 2. Uygulama

```bash
cd mobile
cp .env.example .env      # Supabase → Project Settings → API değerlerini yaz
npm install
npx expo start            # telefonda Expo Go ile QR kodu okut
```

| Değişken | Nereden |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Project Settings → API → Project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API → `anon` `public` anahtarı |

> Uygulamaya yalnızca **anon** anahtarı girer. `service_role` ve AI anahtarları asla `mobile/` içine yazılmaz.

### Kontroller

```bash
cd mobile
npx tsc --noEmit
npx expo lint
```

## Ajanlarla çalışma

Claude ve ChatGPT bu repoda birlikte çalışır. Kurallar `AGENTS.md` dosyasında, güncel durum `docs/HANDOFF.md` dosyasında.
