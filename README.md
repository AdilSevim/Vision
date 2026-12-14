<div align="center">

<img src="docs/assets/hero-en.png" alt="Vision: Making the physical world searchable." width="100%">

**Is what you need in a shop nearby? Vision tells you. When it doesn't know, it doesn't make things up. It asks the shopkeeper.**

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-0B1630?logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.88-0B1630?logo=react&logoColor=61DAFB)](https://reactnative.dev)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20PostGIS-0B1630?logo=supabase&logoColor=3ECF8E)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-0B1630?logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org)
[![COSMOPOL Hackathon 2026](https://img.shields.io/badge/COSMOPOL-Hackathon%202026-FF8A38)](#team)

**English** · [Türkçe](README.tr.md)

</div>

<br>

<div align="center">

https://github.com/user-attachments/assets/0df213df-10f6-46d7-b7e2-913f3bb683dc

<sub>Product film, 1:45 · <a href="https://youtu.be/wNGY88Ws-bw">Watch on YouTube</a> · <a href="docs/assets/vision-film-en.mp4">Download</a></sub>

</div>

---

## The problem

Does the hardware store down the street have a `608ZZ` bearing? Today the only way to find out is still to walk from shop to shop, or to call them one by one.

Small shops are not online. Store dashboards, inventory software and forms are extra work that shopkeepers don't have time for.

## The solution

Vision brings customers and shopkeepers together in one app, and every interaction makes what it knows a little more accurate.

<div align="center">
<img src="docs/assets/showcase-en.png" alt="Vision screens: search by text, search by photo, trust badges, shop details" width="100%">
</div>

| | Customer | Shopkeeper |
|---|---|---|
| **Does** | Types the product, takes a photo, or says it | Adds products by voice or by photo |
| **Gets** | Which shop has it, how far it is, and how reliable that is | Real requests from customers nearby, with no forms |
| **Takes** | Seconds | One tap: **In stock / Not right now / Don't sell it** |

> The app ships in Turkish, so the screens below are in Turkish.

---

## What makes it different

### 1. Verified facts and guesses never look the same

Every result carries one of six states. Only verified information gets a solid badge. An AI guess is drawn with a dashed outline and the note "Stock not verified."

<table>
<tr>
<td width="34%"><img src="docs/assets/screens/05-rozetler.png" alt="Customer reported and Likely badges"></td>
<td>

| State | Meaning |
|---|---|
| `verified_current` | The shopkeeper confirmed it recently |
| `customer_reported` | A customer reported it; dated, not guaranteed |
| `catalog_listed` | In the shop's catalog, stock unknown |
| `ai_likely` | AI guess: this shop probably sells it |
| `stale` | The information is old |
| `unavailable` | Reported as not available |

Every card also answers **"Why is this here?"**: who verified it, when, how far away, and whether the model code matched.

</td>
</tr>
</table>

### 2. When it doesn't know, it asks

If there is no verified result, Vision doesn't stop at a guess. The customer's question lands as a request at a nearby shop, the shopkeeper answers with one tap, and the reply comes back to the customer, before they even leave.

<div align="center">
<img src="docs/assets/talep-dongusu.gif" alt="The customer taps Ask, the shopkeeper answers In stock, and the reply appears in the customer's Asked list" width="88%">
<br><sub>From the product film: the customer asks, the shopkeeper answers.</sub>
</div>

```mermaid
flowchart LR
    A[Customer searches] --> B{Verified<br>result?}
    B -- Yes --> C[Show the shop]
    B -- No --> D[Find likely shops]
    D --> E[Ask the shop:<br>'Do you have it?']
    E --> F[In stock / Not now / Don't sell]
    F --> G[Tell the customer]
    F --> H[(Verification record)]
    H --> A
```

### 3. No extra work for the shopkeeper

<table>
<tr>
<td width="34%"><img src="docs/assets/screens/07-esnaf-dukkanim.png" alt="Shopkeeper home: first steps, add by voice, add by photo"></td>
<td>

- **Add by voice:** "6204 bearing, 4 of them, 180 lira." AI splits out the product, quantity and price; the shopkeeper confirms.
- **Add by photo:** A photo of the product or the shelf. AI identifies it; the shopkeeper confirms.
- **Voice setup:** Shop name, what it sells, opening hours. Spoken, structured by AI.
- **First steps:** First product, first answered request. The shopkeeper sees what creates value.
- **Incoming requests:** A customer nearby is looking. One tap to answer.

</td>
</tr>
</table>

### 4. Built-in adoption

First-run hints, badge explanations, role-based help, a "Write to us" support box, an "Asked" list for customers, and an anonymous usage funnel (`adoption_funnel`). All rate-limited on the server: at most 300 events and 10 support messages per user per day.

---

## Screens

<table>
<tr>
<td align="center" width="25%"><img src="docs/assets/screens/01-hosgeldin.png" alt="Welcome screen"><br><sub><b>Welcome</b></sub></td>
<td align="center" width="25%"><img src="docs/assets/screens/02-ana-ekran.png" alt="Home screen"><br><sub><b>Type, snap or say it</b></sub></td>
<td align="center" width="25%"><img src="docs/assets/screens/03-arama.png" alt="Results for 608ZZ bearing"><br><sub><b>Search by model code</b></sub></td>
<td align="center" width="25%"><img src="docs/assets/screens/04-fotografla-arama.png" alt="Result of a photo search"><br><sub><b>Search by photo</b></sub></td>
</tr>
<tr>
<td align="center"><img src="docs/assets/screens/05-rozetler.png" alt="Trust badges"><br><sub><b>Trust badges</b></sub></td>
<td align="center"><img src="docs/assets/screens/06-dukkan-detayi.png" alt="Shop details"><br><sub><b>Directions, call, message</b></sub></td>
<td align="center"><img src="docs/assets/screens/07-esnaf-dukkanim.png" alt="Shopkeeper screen"><br><sub><b>Shopkeeper: My shop</b></sub></td>
<td align="center" valign="middle"><sub>Captured on a real device.<br><br>Shops labelled "Demo verisi"<br>(demo data) are sample records.</sub></td>
</tr>
</table>

---

## Architecture

```mermaid
flowchart TB
    subgraph App["📱 Mobile app (Expo + React Native)"]
        S[Customer: Search / Find / Go]
        B[Shopkeeper: My shop / Requests / Scan]
    end
    subgraph SB["Supabase"]
        AUTH[Auth]
        DB[(Postgres + PostGIS + pg_trgm<br>RLS, security definer RPCs)]
        EF[Edge Functions<br>identify-product · extract-offer · transcribe]
    end
    AI[OpenAI<br>vision · structuring · speech]
    App -- anon key only --> AUTH
    App -- RPC --> DB
    App -- JWT --> EF
    EF -- server key --> AI
    EF --> DB
```

| Layer | Technology |
|---|---|
| Mobile | Expo SDK 58, expo-router, TypeScript, React Compiler, expo-audio, expo-location, expo-image-picker |
| Data | Supabase Postgres, PostGIS (distance), pg_trgm (model code matching), Row Level Security |
| Business logic | `security definer` RPCs, `search_path = ''`, every write checked for a session and rate-limited |
| AI | Supabase Edge Functions (Deno) → OpenAI. The AI key never ships in the app |
| Search | Model code normalization (`6204-2RS` ≈ `6204 2RS`, `M8×30` ≈ `M8x30`), tiered matching, ranking by distance and trust |

### Database

Migrations in `supabase/migrations/` run in file order:

| Migration | Contents |
|---|---|
| `0001`–`0004` | Profiles, extensions, catalog, shops, stock and events |
| `0005`–`0007` | Feedback, requests and messaging tables with their RPCs |
| `0008`–`0009` | Shopkeeper RPCs and RLS policies |
| `0010`–`0011` | Model code matching and tiered search |
| `0012` | Adoption: events, support, progress, the customer's "Asked" list |
| `0013` | Customer ↔ shopkeeper messaging |
| `0014` | Demo flag read from the shop only |

Details: [docs/DATABASE.md](docs/DATABASE.md) (in Turkish).

---

## Getting started

You need Node 20+, and Docker (for local Supabase) or a Supabase cloud project.

**1. Backend**

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --include-seed
npx supabase secrets set --env-file supabase/functions/.env   # OPENAI_API_KEY lives here, never in git
npx supabase functions deploy identify-product extract-offer transcribe
```

On Windows, one step: `scripts/deploy-cloud.ps1`.

**2. App**

```bash
cd mobile
cp .env.example .env.local   # EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
npm install
npx expo start               # scan the QR code with Expo Go
```

**3. Android APK**

```powershell
.\scripts\build-apk.ps1 -SupabaseUrl "https://<project>.supabase.co" -AnonKey "<anon-key>"
# Output: Desktop\Vision.apk  (arm64 phones + x86_64 emulator)
```

**Checks:** `npx tsc --noEmit` and `npx expo lint` in `mobile/`; database test in `supabase/tests/verify.sql`.

---

## Principles

- **Nothing made up.** Unknown information is shown as unknown.
- **Demo data never looks real.** Sample records are flagged `is_synthetic = true` and labelled "Demo verisi" in the app.
- **Unfinished features don't pretend to work.** They say "Coming soon."
- **Keys:** the app holds only the Supabase anon key. AI and service keys stay in Edge Functions.
- **Copy:** fewest words, most meaning.

## Project structure

```
mobile/              Expo app (the product itself)
  src/app/           screens (expo-router)
  src/components/    UI components
  src/lib/           Supabase client, search, messaging, adoption
  src/i18n/tr.ts     every UI string
supabase/
  migrations/        schema, RLS, RPCs
  functions/         Edge Functions (AI)
  tests/             database verification script
scripts/             APK and cloud setup scripts
docs/                product, data, design and process notes
legacy/web-v0/       first web prototype (archive)
```

A guide to every document: [docs/README.md](docs/README.md)

## Roadmap

- **A map that gets better with use:** every search, answer and "Did you find it?" makes the data more accurate.
- **Next:** making local shelves visible to AI search too (API / MCP).

## Team

Built for COSMOPOL Hackathon 2026.

Product and direction: **Adil Sevim**. The app, database and brand were built by humans and AI agents working together; the rules of that setup are in [AGENTS.md](AGENTS.md) and [ghost/](ghost/).
