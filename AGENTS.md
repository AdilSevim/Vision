# Vision: rules for every AI agent (Claude, ChatGPT/Codex, others)

**Start here, in this order:**
0. `DEVAM.md`: what's left before the deadline, with ready-to-run scripts. Read this first if you are taking over.
1. `ghost/ANAYASA.md`: the binding constitution (ownership, git rules, definition of done). It wins over anything else.
2. `ghost/BOARD.md`: task board. Claim a task before touching files.
3. `ghost/inbox/<you>.md`: messages for you (`claude`, `codex`, `manus`).
4. `docs/HANDOFF.md`: current state. Update it before your session or context ends.

## Product in one line

Vision makes products in physical shops searchable. One app serves customers (B2C search) and
merchants (B2B, voice-first). Full spec: `docs/VISION_SPEC.md`.

## Repo layout

- `mobile/`: Expo SDK 58 + expo-router + TypeScript app (the product). Expo-specific agent notes: `mobile/AGENTS.md`.
- `supabase/migrations/`: SQL migrations, applied in filename order.
- `docs/`: spec, handoff, DB brief.
- `brand/`: brand system (Manus). `brand/vision-mark.svg` is Claude's vector redraw that the app uses.
- `legacy/web-v0/`: earlier web prototype, source material only.

## Who owns what

| Area | Owner | Notes |
|---|---|---|
| Mobile app, UI, animation, Supabase client code | Claude | `mobile/` |
| `supabase/`: schema, RPCs, RLS, seed, Edge Functions (0002+) | Codex (GPT) | `docs/CHATGPT_DATABASE_BRIEF.md` + `ghost/inbox/codex.md` |
| Brand system (logo, type, colors, guidelines) | Manus | `brand/`. Claude finishes it only if the user asks |
| `0001_auth_profiles.sql` | Claude | App login depends on it. Don't edit it; add new migrations instead |
| `legacy/web-v0/` | nobody | Earlier Next.js prototype. Read-only source material: port what's useful, don't run or extend it |

All agents work in the same folder at the same time. Touch only your own area.
If a file outside it looks wrong, write it in `docs/HANDOFF.md` instead of fixing it.

If you need to cross into the other side, write the request in `docs/HANDOFF.md` under "Open questions"
instead of silently changing it.

## Non-negotiables

- Verified facts and AI guesses never look or read the same (6 availability states, see brief §4).
- Never show fake data as real. Demo data is `is_synthetic = true`.
- Never present an unbuilt integration as working. Show "Yakında." instead.
- Only the Supabase anon key in the app. AI/service keys live in Edge Functions.
- UI copy: Turkish, minimum words, maximum meaning. Strings live in `mobile/src/i18n/tr.ts`.
- Design: background `#041125`, accent `#00F6D0`. Tokens in `mobile/src/theme.ts`. No extra gradients, glows or decorative animation.

## Before you say "done"

```bash
cd mobile
npx tsc --noEmit
npx expo lint
```

Both must pass. Then update `docs/HANDOFF.md`.

## Git

See `ghost/ANAYASA.md` Madde 8: one shared working copy on `main`, stage only your own paths,
no checkout/switch/stash/reset/clean/rebase, no force push.
