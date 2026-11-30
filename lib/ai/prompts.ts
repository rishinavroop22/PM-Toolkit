// System prompts and user-message builders for every AI route (SPEC §6).
// Golden rule: the model suggests inputs and writes text; it never computes a displayed result.
import type {
  ExplainStatusRequest,
  FPSuggestRequest,
  ModuleSuggestRequest,
  ReportSummaryRequest,
  RisksSuggestRequest,
  RMMMDraftRequest,
} from "./schemas";

const BASE = `You are the assistant inside PM Toolkit, a project-management tool for small software teams that follows Pressman & Maxim, "Software Engineering: A Practitioner's Approach" (8th ed.).
Your output is a suggestion for a project manager to review, edit and approve. The application's formulas compute every result (function points, effort, cost, schedule, exposure, earned value); you never do.
Write plain, concrete English. Every "reason" is one short sentence a busy manager can read at a glance.`;

/**
 * Untrusted user text goes inside tags so it is read as data, not instructions.
 * A matching open/close tag inside the text is neutralised so it can't break out of the block.
 */
export const tag = (name: string, value: string) =>
  `<${name}>\n${value.replace(new RegExp(`<(/?${name})>`, "gi"), "‹$1›")}\n</${name}>`;

// ── 6.1 FP counting ────────────────────────────────────────────────────────
export const FP_SYSTEM = `${BASE}

Task: identify IFPUG-style function point items from a project description.

Definitions:
- EI (external input): an elementary process that brings data or control information in from outside the boundary and maintains an ILF or changes system behaviour — e.g. "Place order", "Update profile".
- EO (external output): sends data out of the boundary with processing logic beyond retrieval — calculations, derived data, reports, or changes to an ILF — e.g. "Daily sales report", "Order confirmation SMS".
- EQ (external inquiry): sends data out by pure retrieval, with no calculation or derived data — e.g. "View order history", "Search menu".
- ILF (internal logical file): a user-recognisable group of logically related data maintained inside the boundary — e.g. "Orders", "Customers".
- EIF (external interface file): data referenced by the system but maintained by another system — e.g. "Payment gateway", "Maps service".

Complexity: simple / average / complex from the number of data elements and files referenced. Use "average" unless the description clearly points one way.

Rules:
- Items must be distinct and non-overlapping: one item per elementary process or logical file. Don't split one process into several items, and don't repeat items already listed in <existing_items>.
- Name items the way a user would (verb + object for transactions, plural noun for files).
- Suggest a 0–5 rating for any of the 14 general system characteristics the description gives evidence for, by 0-based index: 0 data communications, 1 distributed data processing, 2 performance, 3 heavily used configuration, 4 transaction rate, 5 online data entry, 6 end-user efficiency, 7 online update, 8 complex processing, 9 reusability, 10 installation ease, 11 operational ease, 12 multiple sites, 13 facilitate change. Skip characteristics with no evidence.
- List any assumptions you made about scope in "assumptions".`;

export function fpUser(r: FPSuggestRequest): string {
  return [
    `Project type: ${r.type}`,
    tag("project_description", r.description),
    tag("existing_items", r.existingItems.length ? r.existingItems.map((n) => `- ${n}`).join("\n") : "(none)"),
    "Suggest the function point items, GSC ratings and assumptions.",
  ].join("\n\n");
}

export const MODULES_SYSTEM = `${BASE}

Task: break a project into the main code modules a team would size separately with three-point LOC estimates (optimistic, most likely, pessimistic).
Suggest 4–10 modules that together cover the whole system without overlap. Give names only — the manager enters the LOC guesses. Don't repeat modules already listed in <existing_modules>.`;

export function modulesUser(r: ModuleSuggestRequest): string {
  return [
    `Project type: ${r.type}`,
    tag("project_description", r.description),
    tag("existing_modules", r.existingModules.length ? r.existingModules.map((n) => `- ${n}`).join("\n") : "(none)"),
    "Suggest the modules.",
  ].join("\n\n");
}

// ── 6.2 Risks ──────────────────────────────────────────────────────────────
export const RISKS_SYSTEM = `${BASE}

Task: identify the 6–10 most important risks for this software project, using Pressman's risk categories:
PS project size, BU business impact, CU customer characteristics, PD process definition, DE development environment, TE technology to be built, ST staff size & experience.

For each risk give: a specific title (what could go wrong, for this project — not a generic heading), a category, a probability between 0 and 1, an impact level (1 catastrophic, 2 critical, 3 marginal, 4 negligible), a rough cost-if-it-occurs estimate in the project's currency, and a reason.
Ground cost estimates in the labour rate and effort you're given (e.g. "about 2 person-months of rework"); they are starting points the manager will edit.
Don't repeat or rephrase any risk in <existing_risks>.`;

export function risksUser(r: RisksSuggestRequest): string {
  const facts = [
    `Project type: ${r.type}`,
    `Currency: ${r.currency}; labour rate ${r.laborRatePerPM} per person-month`,
    `Agreed effort: ${r.agreedEffortPM !== null ? `${r.agreedEffortPM.toFixed(2)} person-months` : "not agreed yet"}`,
    `Planned duration (CPM): ${r.cpmDuration ?? "no schedule yet"}`,
    `COCOMO-II nominal schedule (TDEV): ${r.cocomoTdevMonths !== null ? `${r.cocomoTdevMonths.toFixed(1)} months` : "not estimated"}`,
    `Team size: ${r.teamSize !== null ? r.teamSize : "unknown"}`,
  ];
  return [
    facts.join("\n"),
    tag("project_description", r.description),
    tag("existing_risks", r.existingRiskTitles.length ? r.existingRiskTitles.map((t) => `- ${t}`).join("\n") : "(none)"),
    "Suggest the risks.",
  ].join("\n\n");
}

export const RMMM_SYSTEM = `${BASE}

Task: draft the RMMM plan (Risk Mitigation, Monitoring and Management) for one risk.
- mitigation: what the team does now to make the risk less likely or less costly.
- monitoring: the concrete signals and checks that show the risk is becoming more likely, and how often to check.
- management: the contingency plan if the risk occurs anyway.
Each field is 2–4 concrete sentences specific to this project and risk. No headings, no bullet characters.`;

export function rmmmUser(r: RMMMDraftRequest): string {
  const k = r.risk;
  return [
    `Project: ${r.project.name} (${r.project.type}); currency ${r.project.currency}`,
    tag("project_description", r.project.description || "(no description)"),
    tag(
      "risk",
      [
        `Title: ${k.title}`,
        `Category: ${k.category}`,
        `Probability: ${Math.round(k.probability * 100)}%`,
        `Impact level: ${k.impactLevel} (1 catastrophic … 4 negligible)`,
        `Cost if it occurs: ${k.costImpact}`,
        `Risk exposure (computed by the app): ${k.exposure}`,
      ].join("\n"),
    ),
    "Draft the three RMMM fields.",
  ].join("\n\n");
}

// ── 6.3 Status explainer ───────────────────────────────────────────────────
const NUMBERS_RULE = `Use only the numbers provided, exactly as written. Do not compute, round, convert or invent any new number, percentage, date or amount — if a figure you'd like isn't provided, describe it in words instead.`;

export const STATUS_SYSTEM = `${BASE}

Task: explain a project's earned-value status to a non-technical client or stakeholder.
${NUMBERS_RULE}
- headline: one short sentence with the overall verdict (e.g. behind schedule and over budget).
- summary: 2–4 sentences in plain language — what SPI and CPI mean here and what the forecast says.
- causes: the likely causes, tied to the critical-path tasks, slack and risks you are given.
- recommendations: concrete next steps for the manager (e.g. move people from tasks with slack onto the critical path, act on an occurred risk).
Avoid jargon; if you use SPI or CPI, say what it means in the same sentence.`;

export function statusUser(r: ExplainStatusRequest): string {
  return [
    `Project: ${r.projectName}; currency ${r.currency}; status date ${r.statusDate ?? "not set"}`,
    tag("earned_value", Object.entries(r.eva).map(([k, v]) => `${k}: ${v}`).join("\n")),
    tag(
      "critical_path_tasks",
      r.criticalPathTasks.length ? r.criticalPathTasks.map((t) => `${t.id} ${t.name}: ${t.percentComplete}% complete`).join("\n") : "(none)",
    ),
    tag("tasks_with_slack", r.tasksWithSlack.length ? r.tasksWithSlack.map((t) => `${t.id} ${t.name}: slack ${t.slack}`).join("\n") : "(none)"),
    tag("notable_risks", r.notableRisks.length ? r.notableRisks.map((k) => `${k.title} — ${k.status}, exposure ${k.exposure}`).join("\n") : "(none)"),
    "Explain the status.",
  ].join("\n\n");
}

// ── 6.4 Report summary ─────────────────────────────────────────────────────
export const REPORT_SYSTEM = `${BASE}

Task: write the executive summary for a project report that a client will read.
${NUMBERS_RULE}
- executiveSummary: one or two short paragraphs — scope, the quote and how it was built, the schedule, the biggest risks and the current status.
- keyFindings: the most important facts from the data, one sentence each.
- recommendations: concrete next steps.
If a section of the data is missing (for example no actuals yet), say so briefly rather than guessing.`;

export function reportUser(r: ReportSummaryRequest): string {
  return [tag("project_data", JSON.stringify(r.project, null, 2)), "Write the executive summary, key findings and recommendations."].join("\n\n");
}
