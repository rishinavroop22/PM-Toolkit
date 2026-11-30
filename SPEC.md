# PM Toolkit — Project Manager's Toolkit
### Software Project Management (22CS710) course project — full build specification for Claude Code

> **Instructions for Claude Code:** This file is the single source of truth for the project. Read it fully before writing code. Build in the phases listed in §11, one phase at a time, and stop at the end of each phase so the team can review. Every formula in §5 must be implemented exactly as written, as pure functions with unit tests using the test cases given. Never let the AI features (§6) compute any number that is displayed as a result — AI only suggests *inputs* and writes *text*; formulas compute results.

---

## 1. Overview

**PM Toolkit** is a web application that helps a software project manager **estimate, schedule, plan risks for, track, and measure** a software project, using the standard techniques from Pressman & Maxim, *Software Engineering: A Practitioner's Approach* (8th ed.).

**Problem statement:** Small software teams often start projects without proper estimation, scheduling, or risk planning, because existing tools are too complex, too expensive, or don't support standard estimation models. This leads to underquoted projects, missed deadlines and unmanaged risks. PM Toolkit brings FP and COCOMO-II estimation, CPM scheduling, Earned Value Analysis, RMMM risk planning and quality metrics into one lightweight tool, with an AI assistant that helps fill inputs. *AI suggests, formulas calculate, the manager approves.*

**Core loop (the app must make this visible):**
Estimate → Schedule → Plan risks → Quote → Track (EVA) → Correct → Measure → Save baseline → better estimates next time.

**Users:** project managers / team leads at small software companies, freelancers, and students managing their own projects.

---

## 2. Tech stack

| Concern | Choice |
|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript (strict)** |
| Styling | **Tailwind CSS v4** + **shadcn/ui** components (customised to the design system in §8) |
| Animation | **Framer Motion** (`motion`) |
| Charts | **Recharts** |
| Formula rendering | **KaTeX** (`react-katex` or `katex` directly) |
| State + persistence | **Zustand** with `persist` middleware (localStorage). No database required. |
| Validation | **Zod** (forms, imports, AI responses) |
| Forms | React Hook Form + Zod resolver |
| Icons | lucide-react |
| AI | **Anthropic SDK** (`@anthropic-ai/sdk`), called **only from server route handlers** in `app/api/ai/*` |
| Tests | **Vitest** for all calculation code |
| Fonts | **Geist Sans** + **Geist Mono** via `next/font` (package `geist`) |
| Deploy | Vercel (or `npm run build && npm start`) |

Environment variables (`.env.local`, never committed; provide `.env.example`):
```
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-sonnet-5-5
```
**The app must work fully without an API key.** If the key is missing, AI buttons show a disabled state with the tooltip "AI assistant not configured — add ANTHROPIC_API_KEY". Expose `GET /api/ai/status` → `{ enabled: boolean }`.

---

## 3. Folder structure

```
app/
  page.tsx                      # Landing page (animated hero)
  projects/page.tsx             # Project list
  p/[id]/layout.tsx             # App shell: sidebar + top bar
  p/[id]/page.tsx               # Overview dashboard
  p/[id]/estimation/page.tsx    # tabs: FP | LOC | COCOMO-II | Software Eq. | Use Case Pts | OO | Make/Buy | Compare
  p/[id]/schedule/page.tsx      # tabs: Tasks | Gantt | Network | Effort split | EVA
  p/[id]/risks/page.tsx         # tabs: Risk table | Matrix | RMMM plan
  p/[id]/metrics/page.tsx       # tabs: Project metrics | Baselines
  p/[id]/report/page.tsx        # Printable report (print → Save as PDF)
  api/ai/status/route.ts
  api/ai/fp-suggest/route.ts
  api/ai/risks-suggest/route.ts
  api/ai/rmmm-draft/route.ts
  api/ai/explain-status/route.ts
  api/ai/report-summary/route.ts
lib/
  calc/fp.ts  loc.ts  cocomo.ts  softwareEquation.ts  ucp.ts  oo.ts
  calc/decisionTree.ts  reconcile.ts  cpm.ts  eva.ts  effortSplit.ts  risk.ts  metrics.ts
  calc/__tests__/*.test.ts
  ai/client.ts  ai/schemas.ts  ai/prompts.ts
  store/projects.ts             # Zustand store
  types.ts
  format.ts                     # currency (INR default, en-IN lakh formatting), numbers
  sample/quickbite.ts           # sample project data (§9)
components/
  ui/                           # shadcn components
  shell/  (Sidebar, TopBar, ProjectSwitcher, ThemeToggle)
  common/ (ResultCard, AnimatedNumber, ShowWorking, AISuggestButton, AISuggestionBadge, EmptyState, PageHeader)
  estimation/ schedule/ risks/ metrics/ overview/ report/ landing/
```

**Rule:** all maths lives in `lib/calc/*` as pure, typed functions with no React imports. UI components call them. This lets each teammate own a module and test it independently.

---

## 4. Data model (`lib/types.ts`)

```ts
type ID = string;

interface Project {
  id: ID; name: string; description: string; client?: string;
  type: 'web' | 'mobile' | 'desktop' | 'embedded' | 'other';
  currency: 'INR' | 'USD'; laborRatePerPM: number;   // burdened cost per person-month
  startDate: string;                                  // ISO
  durationUnit: 'days' | 'weeks';
  createdAt: string; updatedAt: string;
  estimation: EstimationData; schedule: ScheduleData;
  risks: Risk[]; riskCutoff: number;                  // index of cutoff line in sorted table
  metrics?: ProjectMetricsInput;
  aiNotes?: { statusExplanation?: AIText; reportSummary?: AIText };
}

interface FPItem { id: ID; name: string; type: 'EI'|'EO'|'EQ'|'ILF'|'EIF';
  complexity: 'simple'|'average'|'complex'; source: 'manual'|'ai'; approved: boolean; reason?: string }
interface EstimationData {
  fp: { items: FPItem[]; gsc: number[] /* 14 values 0–5 */; fpPerPM: number };
  loc: { modules: { id: ID; name: string; opt: number; likely: number; pess: number }[]; locPerPM: number };
  cocomo: { mode: 'post-architecture' | 'application-composition';
            ksloc?: number; useLocFromModule: boolean;
            scaleFactors: Record<SFKey, Rating>; effortMultipliers: Record<EMKey, Rating>;
            objectPoints?: { screens: Record<'simple'|'medium'|'difficult', number>;
                             reports: Record<'simple'|'medium'|'difficult', number>;
                             components3GL: number; reusePct: number; productivity: Rating } };
  softwareEquation?: { loc: number; B: number; P: number };
  ucp?: UCPInput; oo?: OOInput; makeBuy?: DecisionNode;
  agreed?: { effortPM: number; method: 'average' | 'fp' | 'loc' | 'cocomo' | 'custom' };
}
interface Task { id: ID; name: string; duration: number; dependsOn: ID[];
  assignee?: string; phase: 'planning'|'analysis'|'design'|'coding'|'testing'|'deployment';
  budget: number; actualCost: number; percentComplete: number /* 0–100 */ }
interface ScheduleData { tasks: Task[]; statusDate?: string; evaMode: 'manual' | 'fromTasks';
  evaManual?: { BAC: number; BCWS: number; BCWP: number; ACWP: number }; evaRule: 'linear' | 'zeroHundred' }
interface Risk { id: ID; title: string; category: 'PS'|'BU'|'CU'|'PD'|'DE'|'TE'|'ST';
  probability: number /* 0–1 */; costImpact: number; impactLevel: 1|2|3|4;
  status: 'open'|'monitoring'|'occurred'|'closed';
  rmmm: { mitigation: string; monitoring: string; management: string };
  source: 'manual'|'ai'; approved: boolean; reason?: string }
interface ProjectMetricsInput { errorsBeforeRelease: number; defectsAfterRelease: number;
  actualLOC: number; actualFP?: number; actualEffortPM: number; actualCost: number;
  docPages?: number; people?: number; phaseErrors?: number[] }
interface Baseline { id: ID; projectName: string; date: string; locPerPM: number; fpPerPM?: number;
  costPerFP?: number; errorsPerKLOC: number; defectsPerKLOC: number; dre: number }
interface AIText { text: string; generatedAt: string; edited: boolean }
```
The store also holds `baselines: Baseline[]` (shared across projects). Provide **Export project (JSON)** and **Import project (JSON, Zod-validated)**.

---

## 5. Modules, features and formulas

Every result card must have a **"Show working"** toggle that reveals the formula (KaTeX) and the substituted numbers step by step. Results recompute live as inputs change.

### 5.1 Estimation (Unit 3)

#### a) Function Points
Weights:

| Type | Simple | Average | Complex |
|---|---|---|---|
| EI (external inputs) | 3 | 4 | 6 |
| EO (external outputs) | 4 | 5 | 7 |
| EQ (external inquiries) | 3 | 4 | 6 |
| ILF (internal logical files) | 7 | 10 | 15 |
| EIF (external interface files) | 5 | 7 | 10 |

- `UFP = Σ count × weight`
- 14 General System Characteristics (each 0–5): data communications, distributed data processing, performance, heavily used configuration, transaction rate, online data entry, end-user efficiency, online update, complex processing, reusability, installation ease, operational ease, multiple sites, facilitate change. Show a short help text for each.
- `VAF = 0.65 + 0.01 × ΣFi`, `FP = UFP × VAF`
- `Effort (PM) = FP / fpPerPM`, `Cost = Effort × laborRatePerPM`, `Cost per FP = Cost / FP`
- UI: items are listed individually (name + type + complexity), grouped by type, so the manager can see *what* was counted. Table of counts × weights auto-builds from the items.

#### b) LOC-based (three-point) estimation
- Per module: `Expected = (opt + 4 × likely + pess) / 6`
- `Total LOC = Σ expected`, `Effort = LOC / locPerPM`, `Cost = Effort × laborRatePerPM`, `Cost per LOC = Cost / LOC`
- Default `locPerPM` = latest baseline average if baselines exist, else 450. Show "from baseline" badge when used.

#### c) COCOMO-II
**Post-architecture mode:**
- `A = 2.94, B = 0.91, C = 3.67, D = 0.28`
- `E = B + 0.01 × ΣSF`
- `PM = A × KSLOC^E × ΠEM`
- `PM_NS` = PM computed with SCED treated as Nominal; `TDEV = C × PM_NS^F × (SCED% / 100)` with `F = D + 0.2 × (E − B)`. (SCED% defaults to 100.)
- `Avg staff = PM / TDEV`
- KSLOC can be typed in or pulled from the LOC module (`useLocFromModule`).

Scale factors (COCOMO II.2000):

| SF | VL | L | N | H | VH | XH |
|---|---|---|---|---|---|---|
| PREC | 6.20 | 4.96 | 3.72 | 2.48 | 1.24 | 0.00 |
| FLEX | 5.07 | 4.05 | 3.04 | 2.03 | 1.01 | 0.00 |
| RESL | 7.07 | 5.65 | 4.24 | 2.83 | 1.41 | 0.00 |
| TEAM | 5.48 | 4.38 | 3.29 | 2.19 | 1.10 | 0.00 |
| PMAT | 7.80 | 6.24 | 4.68 | 3.12 | 1.56 | 0.00 |

Effort multipliers (COCOMO II.2000 post-architecture; blank = rating not defined, disable it in the dropdown):

| EM | VL | L | N | H | VH | XH |
|---|---|---|---|---|---|---|
| RELY | 0.82 | 0.92 | 1.00 | 1.10 | 1.26 | |
| DATA | | 0.90 | 1.00 | 1.14 | 1.28 | |
| CPLX | 0.73 | 0.87 | 1.00 | 1.17 | 1.34 | 1.74 |
| RUSE | | 0.95 | 1.00 | 1.07 | 1.15 | 1.24 |
| DOCU | 0.81 | 0.91 | 1.00 | 1.11 | 1.23 | |
| TIME | | | 1.00 | 1.11 | 1.29 | 1.63 |
| STOR | | | 1.00 | 1.05 | 1.17 | 1.46 |
| PVOL | | 0.87 | 1.00 | 1.15 | 1.30 | |
| ACAP | 1.42 | 1.19 | 1.00 | 0.85 | 0.71 | |
| PCAP | 1.34 | 1.15 | 1.00 | 0.88 | 0.76 | |
| PCON | 1.29 | 1.12 | 1.00 | 0.90 | 0.81 | |
| APEX | 1.22 | 1.10 | 1.00 | 0.88 | 0.81 | |
| PLEX | 1.19 | 1.09 | 1.00 | 0.91 | 0.85 | |
| LTEX | 1.20 | 1.09 | 1.00 | 0.91 | 0.84 | |
| TOOL | 1.17 | 1.09 | 1.00 | 0.90 | 0.78 | |
| SITE | 1.22 | 1.09 | 1.00 | 0.93 | 0.86 | 0.80 |
| SCED | 1.43 | 1.14 | 1.00 | 1.00 | 1.00 | |

Each SF/EM dropdown shows a one-line description of what that driver means. Put these tables in `lib/calc/cocomo.ts` as constants (team: double-check against the COCOMO II.2000 Model Definition Manual).

**Application-composition mode (object points, as presented in Pressman):**
- Weights: screens simple 1 / medium 2 / difficult 3; reports simple 2 / medium 5 / difficult 8; each 3GL component 10.
- `OP = Σ count × weight`, `NOP = OP × (100 − reusePct) / 100`
- PROD by developer experience/environment maturity: VL 4, L 7, N 13, H 25, VH 50
- `Effort (PM) = NOP / PROD`

#### d) Software Equation (Putnam, as in Pressman)
- Inputs: LOC, B (special-skills factor: guidance "≈0.16 for 5–15 KLOC, rising to ≈0.39 above 70 KLOC"), P (productivity parameter: guidance list — real-time embedded ≈2,000; telecom/systems ≈10,000; scientific ≈12,000; business systems ≈28,000).
- `t_min (months) = 8.14 × (LOC / P)^0.43` (valid when t_min > 6 months)
- `E (PM) = 180 × B × t³`, with t = t_min in **years** (valid for E ≥ 20 PM)
- Show validity warnings when outside the ranges.

#### e) Use Case Points (optional, Phase 5)
- UUCW: simple 5, average 10, complex 15 per use case. UAW: simple 1, average 2, complex 3 per actor.
- 13 technical factors (rated 0–5) with weights: distributed system 2, response/throughput 1, end-user efficiency 1, complex processing 1, reusable code 1, easy to install 0.5, easy to use 0.5, portable 2, easy to change 1, concurrent 1, security features 1, third-party access 1, special training 1. `TCF = 0.6 + 0.01 × Σ(weight × rating)`
- 8 environmental factors (rated 0–5) with weights: familiarity with process 1.5, application experience 0.5, OO experience 1, lead analyst capability 0.5, motivation 1, stable requirements 2, part-time workers −1, difficult programming language −2. `ECF = 1.4 − 0.03 × Σ(weight × rating)`
- `UCP = (UUCW + UAW) × TCF × ECF`, `Effort (hours) = UCP × hoursPerUCP` (default 20), convert to PM using 160 h/PM (configurable).

#### f) OO estimation (Lorenz & Kidd, optional, Phase 5)
- Inputs: number of key classes; UI type multiplier (no UI 2.0, text UI 2.25, GUI 2.5, complex GUI 3.0); person-days per class (default 18, range 15–20).
- `Support classes = key × (multiplier − 1)`, `Total classes = key × multiplier`, `Effort (person-days) = total × personDaysPerClass`, convert to PM (20 working days/PM, configurable).

#### g) Make/Buy decision tree (optional, Phase 5)
- Visual tree editor: root decision → options (build / reuse / buy / contract) → chance nodes with probabilities (must sum to 1 at each node; show error otherwise) → leaf costs. Nested chance nodes allowed.
- `Expected cost(node) = Σ probability × expected cost(child)`; highlight the option with the lowest expected cost.

#### h) Compare & agree (reconciling estimates)
- Side-by-side cards + bar chart of effort from every method that has data.
- Show mean, min, max and **spread % = (max − min) / mean × 100**. If spread > 20%, show a warning: "Estimates disagree — recheck inputs."
- Manager picks the **agreed estimate** (average or one method, or a custom value). Agreed effort × labor rate = **base cost**. This flows to the Overview and the Quote.

### 5.2 Scheduling (Unit 4)

#### a) Tasks
Editable table: name, duration, dependencies (multi-select), assignee, phase, budget, actual cost, % complete. Validate: no self-dependency, **no cycles** (detect with topological sort; show which tasks form the cycle).

#### b) CPM (critical path method)
- Forward pass: `ES = max(EF of predecessors)` (0 if none), `EF = ES + duration`
- Project duration = `max(EF)`
- Backward pass: `LF = min(LS of successors)` (project duration if none), `LS = LF − duration`
- `Slack = LS − ES`; critical tasks have slack 0; the critical path is the chain of critical tasks (support multiple critical paths).
- Convert to calendar dates from `project.startDate` and `durationUnit`.

#### c) Gantt chart and network view
- **Gantt:** custom SVG or HTML component (not a heavy library). Bars animate in (grow from left, staggered). Critical tasks are drawn in the danger/critical colour with a subtle glow; slack is shown as a faded extension. Today/status-date line. Hover tooltip with ES/EF/LS/LF/slack.
- **Network view:** activity-on-node diagram (left-to-right layered layout by ES), arrows for dependencies, critical path edges highlighted.

#### d) Effort distribution check (40-20-40)
- Group task effort (duration × assigned people, or budget share — use budget share) by phase: front end (planning + analysis + design), coding, testing (+ deployment).
- Compare to Pressman's guideline (≈40% / 20% / 40%; detail: planning 2–3%, requirements 10–25%, design 20–25%, coding 15–20%, testing 30–40%). Donut chart + friendly notes where the plan is far off.

#### e) Schedule compression what-if
- Slider to compress or stretch the delivery time relative to the nominal schedule. Using the Software Equation relationship `E ∝ 1 / t⁴`: `E_new = E_nominal × (t_nominal / t_new)⁴`. Show how effort (and cost) explodes as the schedule is compressed — the "people and effort" relationship from Unit 4. Warn when compressing more than 25% (impossible region).

#### f) Earned Value Analysis
Two modes:
- **Manual:** enter BAC, BCWS, BCWP, ACWP.
- **From tasks:** at the status date, `BCWS = Σ task budget × planned fraction complete by status date` (linear over the task's ES→EF; or 0/100 rule: full budget only if the task's EF ≤ status date), `BCWP = Σ budget × percentComplete/100` (0/100 rule: full budget only if 100%), `ACWP = Σ actualCost`, `BAC = Σ budget`.

Formulas:
- `SV = BCWP − BCWS`, `SPI = BCWP / BCWS`
- `CV = BCWP − ACWP`, `CPI = BCWP / ACWP`
- `% scheduled for completion = BCWS / BAC`, `% complete = BCWP / BAC`
- `EAC = BAC / CPI`, `ETC = EAC − ACWP`, `VAC = BAC − EAC`
- Status: SPI/CPI ≥ 1 → on track (green), 0.9–1 → watch (amber), < 0.9 → at risk (red).
- Chart: S-curves of planned value, earned value and actual cost over time (from tasks mode).
- If a critical-path task is behind, show: "Task X is on the critical path — this delay moves the end date." If a non-critical task has slack, suggest it as a source of people to reassign.

### 5.3 Risk management (Unit 5)
- **Risk table** columns: risk, category (PS product size, BU business impact, CU customer characteristics, PD process definition, DE development environment, TE technology, ST staff size & experience), probability (%), impact level (1 catastrophic, 2 critical, 3 marginal, 4 negligible), cost impact, **RE = probability × cost impact**, status, source badge (manual/AI).
- Sort by RE (default) or by probability then impact (Pressman's way). Draggable **cutoff line**: risks above it are managed with full RMMM; below are watched.
- **Total risk exposure** = Σ RE of risks above the cutoff → used as **contingency** in the quote.
- **Risk matrix:** 5×4 heat grid (probability bands × impact level), risks as animated dots; click to open.
- **RMMM plan:** for each managed risk, three text fields (mitigation, monitoring, management) + status lifecycle (open → monitoring → occurred/closed) with timestamps. Exportable as part of the report.

### 5.4 Metrics (Unit 2)
Inputs: errors found before release (E), defects after release (D), actual LOC, actual FP (default from estimate), actual effort (PM), actual cost, documentation pages, people; optional errors per phase.

Outputs:
- **DRE = E / (E + D)**
- Phase DRE (optional): `DRE_i = E_i / (E_i + E_{i+1})`
- Size-oriented: errors/KLOC, defects/KLOC, cost per LOC, cost per KLOC, doc pages/KLOC, errors per PM, LOC per PM
- Function-oriented: errors/FP, defects/FP, cost/FP, doc pages/FP, FP per PM
- **Estimate vs actual:** effort, cost, size with % deviation.
- **Save as baseline** button → stores a `Baseline`. **Baselines tab** lists all, shows averages, and charts trends. LOC and FP estimation default their productivity from the baseline average (closing the loop).

### 5.5 Overview dashboard
- KPI cards (animated count-up): agreed effort, quoted price (base cost + contingency), planned duration, SPI, CPI, open managed risks, DRE (if available).
- Mini Gantt, top-5 risks, estimate comparison chart, EVA status chip.
- **"Core loop" stepper** at the top: Estimate → Schedule → Risks → Quote → Track → Measure → Baseline, with each step ticked when it has data; click to navigate.
- **Quote card:** base cost + risk contingency = quote; duration from schedule; note if the CPM duration is shorter than the COCOMO TDEV (flag as schedule risk with a one-click "Add as risk").
- AI status explanation panel (§6.3).

### 5.6 Report (`/p/[id]/report`)
Clean, print-optimised page (light theme forced, A4, page breaks between sections): cover, AI executive summary (§6.4, editable), estimation with working, schedule (Gantt + critical path), risk table + RMMM, EVA, metrics, baseline comparison. Button: **Print / Save as PDF** (`window.print()`).

### 5.7 Global
- Projects list page with create / duplicate / delete (confirm dialog) / import / export.
- **"Load sample project"** button (landing page and empty states) loads QuickBite (§9).
- Settings per project: currency (INR default, formatted with `en-IN` → lakh/crore grouping; USD option), labor rate, start date, duration unit.
- Light/dark theme toggle (dark default), persisted.
- Toasts for save/import/AI events.

---

## 6. AI features

All AI calls go through `app/api/ai/*` route handlers using `@anthropic-ai/sdk` with the model from `ANTHROPIC_MODEL`. Use **tool use with an `input_schema`** (force the tool with `tool_choice`) to get structured JSON, then validate with Zod; on validation failure retry once, then return a friendly error. Keep prompts in `lib/ai/prompts.ts`, schemas in `lib/ai/schemas.ts`. Add a simple per-IP rate limit (e.g. 20 requests / 10 min, in-memory) and a 30 s timeout.

**Golden rules:**
1. AI never produces a displayed calculated number. It suggests inputs (counts, items, risks, probabilities) or writes text from numbers the app already computed and passed in.
2. Everything AI suggests is shown with an **"AI-suggested" badge** (cyan sparkle) and must be **approved** (✓) or edited before it counts. Unapproved AI items are excluded from calculations and shown faded/dashed.
3. Every AI suggestion includes a short `reason` the manager can read.
4. Show a shimmer skeleton while waiting; suggestions animate in one by one (staggered).

### 6.1 FP counting assistant (Estimation → FP tab)
- Input: project description (textarea, prefilled from project description) + project type.
- `POST /api/ai/fp-suggest` → `{ items: { name, type: 'EI'|'EO'|'EQ'|'ILF'|'EIF', complexity, reason }[], gscSuggestions: { index: 0–13, rating: 0–5, reason }[], assumptions: string[] }`
- The system prompt explains IFPUG-style definitions of EI/EO/EQ/ILF/EIF and complexity, and asks for distinct, non-overlapping items.
- UI: "✨ Suggest from description" button → suggestions appear as draft items; "Approve all", per-item approve/edit/delete; GSC suggestions shown as ghost markers on the sliders with "Apply".
- Can also suggest LOC modules: `POST /api/ai/fp-suggest?target=modules` → `{ modules: { name, reason }[] }` (names only — the manager enters the three LOC guesses).

### 6.2 Risk assistant (Risks tab)
- `POST /api/ai/risks-suggest` — input: project description, type, agreed effort, CPM duration vs COCOMO TDEV, team size, existing risk titles (to avoid duplicates). Output: `{ risks: { title, category, probability (0–1), impactLevel (1–4), costImpactEstimate, reason }[] }` (6–10 risks).
- `POST /api/ai/rmmm-draft` — input: one risk + project context. Output: `{ mitigation, monitoring, management }` (concrete, 2–4 sentences each).
- UI: "✨ Suggest risks" adds draft rows; "✨ Draft RMMM" button on each risk fills the three fields as editable drafts.

### 6.3 Status explainer (Schedule → EVA tab and Overview)
- `POST /api/ai/explain-status` — input: the computed EVA values, status date, critical path tasks with % complete, tasks with slack, risks with status "occurred" or high RE. Output: `{ headline, summary, causes: string[], recommendations: string[] }`.
- Prompt: write for a non-technical client/stakeholder; **use only the numbers provided; do not compute or invent new numbers.**
- UI: "✨ Explain status" → animated card with headline, summary, causes and recommendations; "Copy as email" button; saved to `project.aiNotes.statusExplanation` with timestamp; "Regenerate".

### 6.4 Report summary (Report page)
- `POST /api/ai/report-summary` — input: a compact JSON summary of the whole project (all computed results). Output: `{ executiveSummary, keyFindings: string[], recommendations: string[] }`.
- Editable before printing; saved to `project.aiNotes.reportSummary`.

---

## 7. Validation & UX rules
- All numeric inputs validated (no negatives; probability 0–100%; GSC 0–5; FP items need a name).
- Empty states with an illustration-style icon, one sentence, and two buttons: "Add manually" / "✨ Suggest with AI" (or "Load sample project").
- Inline warnings in amber, errors in red, with plain-language messages.
- Autosave to localStorage; "Saved" indicator in the top bar.
- Keyboard: `Ctrl/Cmd+K` command palette to jump between modules and actions (shadcn `Command`).
- Responsive: designed for desktop (≥1280px) first, usable on tablet; sidebar collapses on small screens.
- Accessibility: WCAG AA contrast, visible focus rings, labels on all inputs, charts have text summaries.

---

## 8. Design system — "animated, professional"

### Personality
Calm, precise, premium — like a modern fintech/analytics SaaS (think Linear / Vercel / Stripe dashboards). Dense data, generous spacing, no clutter, motion that explains rather than decorates.

### Typography
- **Geist Sans** for all UI and headings; **Geist Mono** for numbers in result cards, formulas' substituted values, IDs and code-like text. Use `font-variant-numeric: tabular-nums` on all numbers.
- Scale: display 56/60 (landing hero, weight 600, tracking −0.03em) · h1 32/40 (600, −0.02em) · h2 24/32 (600) · h3 18/28 (600) · body 14/22 (400) · small 12/16 (500, muted) · KPI numbers 36/40 mono (600).

### Colour tokens (CSS variables, Tailwind theme)
Dark (default):
```
--bg:        #0B1020   /* ink */
--surface:   #121A2E
--surface-2: #18223A
--border:    #24304D
--text:      #E6EAF2
--muted:     #8A96B0
```
Light:
```
--bg:        #F6F7FB
--surface:   #FFFFFF
--surface-2: #F0F2F7
--border:    #E3E7EF
--text:      #0F172A
--muted:     #5B6478
```
Brand & semantic (both themes):
```
--primary:   #4C6FFF   /* cobalt — buttons, links, focus ring */
--primary-2: #22D3EE   /* cyan — gradients, AI accents */
--success:   #10B981
--warning:   #F59E0B
--danger:    #EF4444   /* also used for critical path */
```
Module accents (sidebar icons, page headers, charts): Estimation `#4C6FFF` · Scheduling `#8B5CF6` · Risks `#F59E0B` · Metrics `#10B981` · AI `#22D3EE`.
Brand gradient: `linear-gradient(135deg, #4C6FFF 0%, #22D3EE 100%)` — use sparingly (logo, hero headline highlight, primary CTA hover, AI buttons).
Cards: `--surface`, 1px `--border`, radius 14px, subtle shadow in light mode; in dark mode a faint top inner highlight (`inset 0 1px 0 rgba(255,255,255,0.04)`).

### Layout
- App shell: left sidebar (240px, collapsible to 64px icons) with logo, project switcher, module nav (icon + label + accent dot), and settings at bottom. Top bar: breadcrumb, saved indicator, AI status pill, theme toggle, command-palette hint.
- Content max-width 1400px, 24–32px padding, 12-column grid, 16–24px gaps.

### Motion (Framer Motion)
- **Page transitions:** fade + 8px rise, 250ms, `easeOut`.
- **Card entrance:** staggered (40ms per card) fade/rise on first load of a page.
- **Numbers:** `AnimatedNumber` count-up/tween (400ms) whenever a result changes.
- **Show working:** steps reveal one by one (height auto + fade, 60ms stagger).
- **Gantt:** bars grow from left with stagger; critical path bars get a slow glow pulse (2.5s, subtle).
- **Charts:** Recharts animation on mount (600ms); no re-animation on every keystroke (debounce 300ms).
- **Risk matrix:** dots spring into cells; moving a risk animates its dot to the new cell (`layout` animation).
- **AI:** shimmer skeletons while loading; suggestions slide in one by one; AI buttons have an animated gradient border.
- **Landing hero:** slow-moving gradient mesh/aurora background + faint grid, headline words fade up in sequence, a floating mock dashboard preview with parallax tilt on mouse move, and a "core loop" animated ring diagram of the 7 steps.
- Micro-interactions: buttons scale 0.98 on press, hover lift (−1px) on cards, sidebar active indicator slides between items (`layoutId`).
- **Respect `prefers-reduced-motion`**: disable non-essential motion, keep instant state changes.
- Never animate longer than 600ms for UI feedback; nothing should block input.

### Landing page sections
1. Hero: headline "Plan software projects with confidence." with gradient highlight on "confidence", subtext with the problem statement in one line, CTAs: **Open toolkit** (primary) and **Load sample project** (secondary).
2. Four module cards (Estimation, Scheduling, Risk, Metrics) with icon, accent colour and 3 bullet features each; hover reveals a mini animated preview.
3. "AI suggests, formulas calculate, you approve." section explaining the human-in-the-loop design.
4. Core loop diagram (animated).
5. Footer: course name (22CS710 Software Project Management), team names placeholder, textbook credit.

---

## 9. Sample project: QuickBite (also used as acceptance test data)

Project: "QuickBite Food Ordering App", web, INR, labor rate ₹60,000/PM, duration unit weeks.

**FP:** all items average. EI 12, EO 8, EQ 10, ILF 6, EIF 3 (create named items, e.g. EI: login, signup, add to cart, update cart, place order, add address, apply coupon, rate order, admin add item, admin edit item, admin update order status, update profile; EIF: payment gateway, maps service, SMS service). GSC sum = 42 (spread values across the 14). fpPerPM = 6.5.

**LOC modules:** User & Login 1500/2000/3100 · Menu & Search 2000/3000/4600 · Cart & Orders 3000/4500/6600 · Payment 1800/2500/3800 · Admin & Reports 1500/2200/3500. locPerPM = 450.

**COCOMO-II (post-architecture):** KSLOC from LOC module (14.7). SF: PREC H, FLEX H, RESL N, TEAM H, PMAT N. EM: ACAP H, PCAP H, TOOL H, all others N.

**Tasks (weeks):**
| ID | Task | Dur | Depends | Phase | Budget (₹) |
|---|---|---|---|---|---|
| A | Requirements & SRS | 6 | – | analysis | 2,00,000 |
| B | UI/UX design | 5 | A | design | 1,50,000 |
| C | Database design | 4 | A | design | 1,00,000 |
| D | Backend APIs | 16 | C | coding | 6,00,000 |
| E | Frontend screens | 14 | B | coding | 4,50,000 |
| F | Payment integration | 6 | D | coding | 2,00,000 |
| G | Integration & testing | 8 | E, F | testing | 3,50,000 |
| H | Deployment | 2 | G | deployment | 50,000 |
(BAC = ₹21,00,000.) EVA manual sample at week 20: BCWS 10,00,000, BCWP 8,50,000, ACWP 9,50,000.

**Risks:**
| Risk | Cat | P | Cost |
|---|---|---|---|
| Client keeps changing requirements | CU | 0.60 | 1,50,000 |
| Payment gateway integration problems | TE | 0.40 | 2,00,000 |
| Key backend developer leaves | ST | 0.20 | 3,00,000 |
| Schedule tighter than estimate | BU | 0.50 | 1,00,000 |
| Server costs higher than planned | BU | 0.30 | 40,000 |
Cutoff after the 4th risk.

**Metrics:** E = 180, D = 20, actual LOC 15,200, actual effort 38 PM, actual cost ₹22,80,000.

---

## 10. Required unit tests (Vitest) — results must match (±0.5% unless stated)

| Function | Input | Expected |
|---|---|---|
| FP (QuickBite) | as §9 | UFP = 209, VAF = 1.07, FP = 223.63, effort = 34.40 PM |
| FP (Pressman example) | UFP 320, ΣFi 52 | FP = 374.4 (book rounds to 375); at 6.5 FP/PM → 57.6 PM |
| LOC three-point (QuickBite) | as §9 | module expected 2100, 3100, 4600, 2600, 2300; total 14,700; effort 32.67 PM; cost ₹19,60,000 |
| LOC (Pressman example) | 33,200 LOC, 620 LOC/PM, $8,000/PM | ≈ 53.5 PM, ≈ $428,000 (book: 54 PM, $431,000 after rounding) |
| COCOMO-II (QuickBite) | as §9 | ΣSF = 15.62, E = 1.0662, ΠEM = 0.6732, PM ≈ 34.76, TDEV ≈ 11.07 months, staff ≈ 3.1 |
| COCOMO-II all nominal | 14.7 KSLOC | ΣSF = 18.97, E = 1.0997, PM ≈ 56.5 |
| Software Equation (Pressman example) | LOC 33,200, P 12,000, B 0.28 | t_min ≈ 12.6 months, E ≈ 58 PM |
| Decision tree (Pressman make/buy) | build: 0.3×380K, 0.7×450K; reuse: 0.4×275K, 0.6×[0.2×310K, 0.8×490K]; buy: 0.7×210K, 0.3×400K; contract: 0.6×350K, 0.4×500K | build 429K, reuse 382.4K, buy 267K, contract 410K → choose buy |
| Reconcile | 34.40, 32.67, 34.76 | mean ≈ 33.94, spread ≈ 6.2% (no warning) |
| CPM (QuickBite) | tasks §9 | duration 42; critical path A→C→D→F→G→H; slack B = 7, E = 7, others 0 |
| CPM cycle | A→B, B→A | throws/returns cycle [A, B] |
| EVA | BAC 21L, BCWS 10L, BCWP 8.5L, ACWP 9.5L | SV −1.5L, SPI 0.85, CV −1.0L, CPI 0.8947, EAC ≈ 23.47L, ETC ≈ 13.97L, VAC ≈ −2.47L, % complete 40.48% |
| Compression | E 34, compress t by 20% | E_new = 34 / 0.8⁴ ≈ 83.0 PM |
| Risk exposure | QuickBite risks | REs 90,000 / 80,000 / 60,000 / 50,000 / 12,000; managed total (cutoff 4) = 2,80,000 |
| Metrics | QuickBite metrics, FP 223.63 | DRE 0.90, errors/KLOC 11.84, defects/KLOC 1.32, LOC/PM 400, cost/FP ≈ ₹10,195 |

---

## 11. Build phases (stop and report after each)

- **Phase 0 — Foundation:** scaffold Next.js + TS + Tailwind + shadcn + Framer Motion + fonts; design tokens (§8) in light/dark; app shell (sidebar, top bar, theme toggle, page transitions); Zustand store with persistence; types; project list + create/settings; QuickBite sample loader (data only); empty module pages with headers.
- **Phase 1 — Calculation engine:** all `lib/calc/*` functions + every test in §10 passing (`npm test`).
- **Phase 2 — Module UIs:** Estimation (FP, LOC, COCOMO-II both modes, Software Equation, Compare & agree), Scheduling (tasks, CPM, Gantt, network view, effort split, compression, EVA both modes), Risks (table, cutoff, matrix, RMMM), Metrics (metrics, estimate vs actual, baselines). "Show working" on every result.
- **Phase 3 — Integration:** Overview dashboard, quote card, core-loop stepper, report page with print styles, JSON import/export, command palette.
- **Phase 4 — AI:** API routes, schemas, prompts, status endpoint, rate limit; FP assistant, risk + RMMM assistant, status explainer, report summary; approval UX and badges; graceful no-key mode.
- **Phase 5 — Polish & extras:** landing page with full animations; Use Case Points, OO estimation, Make/Buy tree; reduced-motion pass; accessibility pass; responsive pass; README with setup, screenshots placeholders, and an explanation of each formula.

## 12. Definition of done
- `npm run build` succeeds with no TypeScript errors; `npm test` passes; ESLint clean.
- QuickBite sample loads and every screen shows correct numbers matching §10.
- App works fully with no API key; AI features work with a key.
- Lighthouse accessibility ≥ 90 on Overview and Estimation pages.
- README explains setup (`npm i`, `.env.local`, `npm run dev`), architecture, module ownership, and the core loop.

## 13. Team ownership (suggested for 4 members — adjust names)
| Member | Owns |
|---|---|
| Member 1 | Phase 0 foundation, design system, landing page, Overview, Report |
| Member 2 | Estimation module (`fp`, `loc`, `cocomo`, `softwareEquation`, `ucp`, `oo`, `decisionTree`, `reconcile`) + FP AI assistant |
| Member 3 | Scheduling module (`cpm`, `effortSplit`, `eva`, Gantt, network) + status explainer AI |
| Member 4 | Risk + Metrics modules (`risk`, `metrics`, baselines) + risk/RMMM AI + report summary AI |

Git workflow: Member 1 completes Phase 0 on `main` first. Then each member works on a `feature/<module>` branch, opens a pull request, and another member reviews before merging. Run `npm test` before every PR.
