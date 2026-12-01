# PM Toolkit

**Project Manager's Toolkit** — the 22CS710 Software Project Management course project.

PM Toolkit helps a software project manager **estimate, schedule, plan risks for, track and measure** a project, using the
techniques from Pressman & Maxim, *Software Engineering: A Practitioner's Approach* (8th ed.). Every result has a
**Show working** panel with the formula and the numbers substituted in. *AI suggests, formulas calculate, you approve.*

The full specification is in [SPEC.md](SPEC.md).

---

## Contents

- [Setup](#setup)
- [The core loop](#the-core-loop)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Module ownership](#module-ownership)
- [Formulas](#formulas)
- [AI assistant (optional)](#ai-assistant-optional)
- [Testing and quality checks](#testing-and-quality-checks)

---

## Setup

Requirements: **Node.js 20+** and npm.

```bash
npm i
cp .env.example .env.local   # optional — only needed for the AI assistant (on Windows: copy .env.example .env.local)
npm run dev                  # http://localhost:3000
```

Then open the app and click **Load sample project** to explore **QuickBite**, a fully worked example, or start a new
project from scratch.

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm test` | Vitest — every calculation and the AI helpers |
| `npm run lint` | ESLint |

**Data:** projects are saved in your browser's `localStorage` (key `pm-toolkit`). There is no database or account.
Use **Export** on the projects page to save a project as JSON, and **Import** to load it on another machine.

**Deploying:** any Node host works — `npm run build && npm start`, or Vercel. Set `ANTHROPIC_API_KEY` in the host's
environment if you want the AI features.

---

## The core loop

```
Estimate → Schedule → Plan risks → Quote → Track (EVA) → Correct → Measure → Save baseline
    ↑                                                                              │
    └──────────────────── better productivity figures for the next estimate ───────┘
```

1. **Estimate** — size and effort with FP, LOC, COCOMO-II, the software equation, use case points or OO; compare them
   and **agree** one effort figure. Agreed effort × labour rate = **base cost**.
2. **Schedule** — tasks and dependencies give the **critical path** and the delivery date.
3. **Plan risks** — risk exposure above the cutoff line becomes the **contingency**.
4. **Quote** — base cost + contingency.
5. **Track** — earned value (SPI, CPI) at the status date; the status explainer says what it means.
6. **Correct** — reassign people from tasks with slack to late critical tasks; act on risks.
7. **Measure** — DRE and productivity from the actuals.
8. **Save baseline** — stored productivity becomes the default for the next project's LOC and FP estimates.

The Overview page shows this loop as a stepper, ticking each step once the project has data for it.

---

## Screenshots

All taken from the QuickBite sample in the dark theme.

**Landing page**

![Landing page](docs/screenshots/landing.png)

**Overview dashboard — core loop, KPIs, schedule and quote**

![Overview dashboard — core loop, KPIs, schedule and quote](docs/screenshots/overview.png)

**Estimation — function points, with “Show working” open**

![Estimation — function points, with “Show working” open](docs/screenshots/estimation-fp.png)

**Estimation — compare methods and agree one effort figure**

![Estimation — compare methods and agree one effort figure](docs/screenshots/estimation-compare.png)

**Estimation — make/buy decision tree (Pressman's example)**

![Estimation — make/buy decision tree (Pressman's example)](docs/screenshots/estimation-makebuy.png)

**Schedule — Gantt chart with the critical path**

![Schedule — Gantt chart with the critical path](docs/screenshots/schedule-gantt.png)

**Schedule — earned value: status explanation and S-curves**

![Schedule — earned value: status explanation and S-curves](docs/screenshots/schedule-eva.png)

**Risks — risk table with the managed-risk cutoff**

![Risks — risk table with the managed-risk cutoff](docs/screenshots/risks-table.png)

**Metrics — actuals, DRE and productivity**

![Metrics — actuals, DRE and productivity](docs/screenshots/metrics.png)

**Printable report**

![Printable report](docs/screenshots/report.png)

---|---|
| Landing page | `docs/screenshots/landing.png` |
| Overview dashboard | `docs/screenshots/overview.png` |
| Estimation — function points | `docs/screenshots/estimation-fp.png` |
| Estimation — compare & agree | `docs/screenshots/estimation-compare.png` |
| Estimation — make/buy tree | `docs/screenshots/estimation-makebuy.png` |
| Schedule — Gantt and critical path | `docs/screenshots/schedule-gantt.png` |
| Schedule — earned value | `docs/screenshots/schedule-eva.png` |
| Risks — table and cutoff | `docs/screenshots/risks-table.png` |
| Metrics and baselines | `docs/screenshots/metrics.png` |
| Printable report | `docs/screenshots/report.png` |

---

## Architecture

**Stack:** Next.js 15 (App Router) + TypeScript (strict), Tailwind CSS v4, Radix-based UI components, Motion for
animation, Recharts, KaTeX, Zustand (persisted to `localStorage`), Zod, Vitest, and the Anthropic SDK (server routes only).

```
app/
  page.tsx                    landing page
  projects/page.tsx           project list, import / export
  p/[id]/layout.tsx           app shell (sidebar, top bar)
  p/[id]/page.tsx             Overview dashboard
  p/[id]/estimation|schedule|risks|metrics|report/
  api/ai/*                    AI route handlers (server only)
lib/
  calc/                       ALL maths — pure, typed functions, no React (unit-tested)
  derive.ts                   runs the calc functions over a project → every derived result
  types.ts / schemas.ts       data model / Zod schema for JSON import
  store/projects.ts           Zustand store (persisted)
  sample/quickbite.ts         the QuickBite sample project
  ai/                         AI schemas, prompts, client, rate limit, request builders
components/
  ui/  shell/  common/        primitives, app shell, shared pieces (ResultCard with "Show working", …)
  landing/ overview/ estimation/ schedule/ risks/ metrics/ report/
```

**The one rule:** every number shown on screen comes from a function in `lib/calc/*`. Components call those functions
(usually through `lib/derive.ts`); they never do the maths themselves, and the AI never computes a displayed result.
This keeps each module testable on its own and lets each teammate own a module.

**Accessibility and motion:** colours meet WCAG AA contrast in both themes, every control has an accessible name, and
all motion respects `prefers-reduced-motion` (Motion's `reducedMotion="user"` plus a CSS fallback).

---

## Module ownership

| Member | Owns |
|---|---|
| Member 1 | Foundation, design system, landing page, Overview, Report |
| Member 2 | Estimation (`fp`, `loc`, `cocomo`, `softwareEquation`, `ucp`, `oo`, `decisionTree`, `reconcile`) + FP AI assistant |
| Member 3 | Scheduling (`cpm`, `effortSplit`, `eva`, Gantt, network) + status explainer AI |
| Member 4 | Risks + Metrics (`risk`, `metrics`, baselines) + risk/RMMM AI + report summary AI |

Git workflow: work on a `feature/<module>` branch, open a pull request, have another member review it, and run
`npm test` before every PR.

---

## Formulas

All formulas live in `lib/calc/`. PM = person-months.

### Estimation

**Function points** (`fp.ts`) — count what the system does, from the user's point of view.

- Each item is an external input (EI), output (EO), inquiry (EQ), internal logical file (ILF) or external interface
  file (EIF), rated simple / average / complex:

  | Type | Simple | Average | Complex |
  |---|---|---|---|
  | EI | 3 | 4 | 6 |
  | EO | 4 | 5 | 7 |
  | EQ | 3 | 4 | 6 |
  | ILF | 7 | 10 | 15 |
  | EIF | 5 | 7 | 10 |

- `UFP = Σ count × weight` — unadjusted function points.
- 14 general system characteristics, each rated 0–5: `VAF = 0.65 + 0.01 × ΣFi`, so the adjustment is between 0.65 and 1.35.
- `FP = UFP × VAF`, `Effort = FP / (FP per PM)`, `Cost = Effort × labour rate`, `Cost per FP = Cost / FP`.

**LOC, three-point** (`loc.ts`) — size each module with an optimistic, most likely and pessimistic guess.

- `Expected = (opt + 4 × likely + pess) / 6` — a weighted average that leans on the most likely value; `σ = (pess − opt) / 6`.
- `Total LOC = Σ expected`, `Effort = LOC / (LOC per PM)`, `Cost = Effort × rate`.

**COCOMO-II** (`cocomo.ts`) — effort grows faster than size; scale factors set how much faster.

- Post-architecture: `E = 0.91 + 0.01 × ΣSF`, `PM = 2.94 × KSLOC^E × ΠEM`.
  - The five scale factors (PREC, FLEX, RESL, TEAM, PMAT) change the exponent.
  - The 17 effort multipliers (reliability, complexity, team capability, tools, …) scale the result.
- Schedule: `TDEV = 3.67 × PM_NS^F × SCED% / 100`, with `F = 0.28 + 0.2 × (E − 0.91)`. `PM_NS` is the effort with SCED at nominal.
- Average staff = `PM / TDEV`.
- Application composition (object points):
  - `OP = Σ count × weight` (screens, reports, 3GL components).
  - `NOP = OP × (100 − reuse%) / 100`.
  - `Effort = NOP / PROD`.

**Software equation** (`softwareEquation.ts`, Putnam):

- `t_min = 8.14 × (LOC / P)^0.43` months — the shortest possible schedule. It is valid above 6 months.
- `E = 180 × B × t³`, with `t` in years. It is valid for E ≥ 20 PM.
- B is a special-skills factor and P a productivity parameter.

**Use case points** (`ucp.ts`):

- Use cases weigh 5 / 10 / 15 by complexity, and actors weigh 1 / 2 / 3. `UUCW` and `UAW` are the weighted sums.
- 13 technical factors give `TCF = 0.6 + 0.01 × Σ(weight × rating)`.
- 8 environmental factors give `ECF = 1.4 − 0.03 × Σ(weight × rating)`. Negative weights, such as part-time workers, *raise* effort.
- `UCP = (UUCW + UAW) × TCF × ECF`, `Hours = UCP × hours per UCP` (default 20), `Effort = Hours / hours per PM` (default 160).

**OO estimation** (`oo.ts`, Lorenz & Kidd) — count key business classes, then add support classes for the UI:

- The multiplier depends on the UI: none 2.0, text 2.25, GUI 2.5, complex GUI 3.0.
- `Support classes = key × (multiplier − 1)`, `Total = key × multiplier`.
- `Effort (days) = total × person-days per class` (15–20, default 18), `Effort (PM) = days / 20`.

**Make/buy decision tree** (`decisionTree.ts`):

- A chance node's expected cost is `Σ probability × expected cost(child)`. A leaf's is its cost.
- The decision picks the option with the **lowest expected cost**.
- The probabilities under each chance node must add up to 1.

**Compare & agree** (`reconcile.ts`):

- `mean`, `min`, `max` of the methods that have data, and `spread % = (max − min) / mean × 100`. Above 20% the app warns
  that the estimates disagree.
- The manager picks the average, one method or a custom value. **Base cost = agreed effort × labour rate.**

### Scheduling

**Critical path** (`cpm.ts`):

- Forward pass: `ES = max(EF of predecessors)`, `EF = ES + duration`.
- Backward pass: `LF = min(LS of successors)`, `LS = LF − duration`.
- `Slack = LS − ES`. Tasks with zero slack are critical: any delay to them moves the end date.
- Dependency cycles are detected with a topological sort.

**Effort split** (`effortSplit.ts`) — the budget share by phase, compared with Pressman's 40-20-40 guideline:
front end (planning, analysis, design) / coding / testing and deployment.

**Schedule compression** (`softwareEquation.ts`) — effort is proportional to `1 / t⁴`, so
`E_new = E_nominal × (t_nominal / t_new)⁴`. Compressing by more than 25% is flagged as impossible.

**Earned value** (`eva.ts`):

- BCWS is the planned value, BCWP the earned value, ACWP the actual cost and BAC the total budget.
- `SV = BCWP − BCWS`, `SPI = BCWP / BCWS` — schedule: SPI below 1 means behind.
- `CV = BCWP − ACWP`, `CPI = BCWP / ACWP` — cost: CPI below 1 means over budget.
- `EAC = BAC / CPI`, `ETC = EAC − ACWP`, `VAC = BAC − EAC`.
- Status bands: at least 1 is on track, 0.9–1 is watch, below 0.9 is at risk.

### Risks

**Risk exposure** (`risk.ts`) — `RE = probability × cost impact`.

- Risks are sorted by RE (or by probability, then impact).
- Risks above the **cutoff** get a full RMMM plan (mitigation, monitoring, management).
- `Contingency = Σ RE of the risks above the cutoff`, and `Quote = base cost + contingency` (`quote.ts`).
- If the CPM duration is shorter than COCOMO's TDEV, the Overview flags it as a schedule risk.

### Metrics

**Quality and productivity** (`metrics.ts`):

- `DRE = E / (E + D)` — the share of defects caught before release, where E is errors found before release and D is defects found after.
- Size-oriented: errors and defects per KLOC, cost per LOC, LOC per PM.
- Function-oriented: errors and defects per FP, cost per FP, FP per PM.
- Estimate vs actual shows the % deviation.
- **Baselines** store these figures; their averages become the default productivity for the next LOC and FP estimates.

### QuickBite check values

| Result | Value |
|---|---|
| FP | UFP 209, VAF 1.07, FP 223.63, 34.40 PM |
| LOC | 14,700 LOC, 32.67 PM |
| COCOMO-II | 34.76 PM, TDEV 11.07 months |
| Agreed effort | 33.94 PM (average), spread 6.2% |
| Schedule | 42 weeks, critical path A→C→D→F→G→H |
| EVA (week 20) | SPI 0.85, CPI 0.89 |
| Contingency | ₹2,80,000 |
| Quote | ₹23,16,634 |
| Make/buy (Pressman's example) | build 429K, reuse 382.4K, buy 267K, contract 410K → buy |

---

## AI assistant (optional)

Set `ANTHROPIC_API_KEY` in `.env.local`, and optionally `ANTHROPIC_MODEL` (default `claude-sonnet-5-5`). Without a key,
every AI button is disabled with a tooltip and the rest of the app works unchanged.

What it does:
- Suggests function point items, characteristic ratings and LOC modules from the project description.
- Suggests risks and drafts RMMM plans.
- Explains the earned-value status in plain language, with a "Copy as email" option.
- Drafts the report's executive summary.

How it is kept in check:
- The AI only **suggests inputs or writes text** — it never computes a displayed number. Status and report prompts get
  figures already computed and formatted by `lib/calc`.
- Suggestions arrive as unapproved drafts with an **AI** badge and a reason. They are left out of every calculation until approved.

Implementation:
- Routes live in `app/api/ai/*`.
- Requests and responses are validated with Zod (`lib/ai/schemas.ts`), using structured outputs.
- Each request has a 30-second timeout, and each IP is limited to 20 requests per 10 minutes.
- The key is only read on the server (`lib/ai/client.ts` is `server-only`).

---

## Testing and quality checks

```bash
npm test        # every formula in SPEC §10, plus the AI helpers
npm run lint
npm run build
```

To check accessibility, run Lighthouse in Chrome DevTools on the Overview and Estimation pages with the QuickBite
sample loaded. The target is ≥ 90.
