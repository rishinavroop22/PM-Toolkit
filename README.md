# PM Toolkit

Project Manager's Toolkit — 22CS710 Software Project Management course project.
Estimate → Schedule → Plan risks → Quote → Track (EVA) → Correct → Measure → Save baseline.

The full specification lives in [SPEC.md](SPEC.md). This README is expanded in Phase 5.

## Setup

```bash
npm i
cp .env.example .env.local   # optional — the app works fully without an API key
npm run dev                  # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | Vitest (all calculation code) |
| `npm run lint` | ESLint |

## AI assistant (optional)

Set `ANTHROPIC_API_KEY` in `.env.local` (and optionally `ANTHROPIC_MODEL`, default `claude-sonnet-5-5`). Without a key every
AI button is disabled with a tooltip and the rest of the app works unchanged.

- The AI only **suggests inputs or writes text** — it never computes a displayed number. Status and report prompts get figures
  already computed (and formatted) by `lib/calc`.
- Suggestions arrive as unapproved drafts with an **AI** badge and a reason; they are excluded from every calculation until approved.
- Routes live in `app/api/ai/*` (FP items/modules, risks, RMMM, status explainer, report summary, `status`). Requests and
  responses are validated with Zod (`lib/ai/schemas.ts`), using structured outputs, a 30 s timeout and a per-IP limit of 20 requests / 10 min.
- The key is only read on the server (`lib/ai/client.ts` is `server-only`).

## Architecture (so far)

- `app/` — Next.js 15 App Router pages. `p/[id]/layout.tsx` is the app shell; `p/[id]/template.tsx` does page transitions.
- `lib/types.ts` — data model (SPEC §4). `lib/schemas.ts` — Zod schema for JSON import.
- `lib/store/projects.ts` — Zustand store, persisted to `localStorage` under `pm-toolkit`.
- `lib/sample/quickbite.ts` — the QuickBite sample project (SPEC §9).
- `lib/calc/` — pure calculation functions (Phase 1). No React imports allowed.
- `lib/ai/` — AI schemas, prompts, server client, rate limit, and request builders that pre-format the computed figures.
- `components/ui/` — shadcn-style primitives on Radix, themed with the §8 tokens in `app/globals.css`.
- `components/shell/` — sidebar, top bar, project switcher, theme toggle, settings dialog.

## Build phases

- [x] Phase 0 — Foundation
- [x] Phase 1 — Calculation engine
- [x] Phase 2 — Module UIs
- [x] Phase 3 — Integration
- [x] Phase 4 — AI
- [ ] Phase 5 — Polish & extras
