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

## Architecture (so far)

- `app/` — Next.js 15 App Router pages. `p/[id]/layout.tsx` is the app shell; `p/[id]/template.tsx` does page transitions.
- `lib/types.ts` — data model (SPEC §4). `lib/schemas.ts` — Zod schema for JSON import.
- `lib/store/projects.ts` — Zustand store, persisted to `localStorage` under `pm-toolkit`.
- `lib/sample/quickbite.ts` — the QuickBite sample project (SPEC §9).
- `lib/calc/` — pure calculation functions (Phase 1). No React imports allowed.
- `components/ui/` — shadcn-style primitives on Radix, themed with the §8 tokens in `app/globals.css`.
- `components/shell/` — sidebar, top bar, project switcher, theme toggle, settings dialog.

## Build phases

- [x] Phase 0 — Foundation
- [ ] Phase 1 — Calculation engine
- [ ] Phase 2 — Module UIs
- [ ] Phase 3 — Integration
- [ ] Phase 4 — AI
- [ ] Phase 5 — Polish & extras
