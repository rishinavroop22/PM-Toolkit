// Zod schemas for every AI route: what the browser sends (…Request) and what Claude must return (…Output).
// SPEC §6. Outputs are *inputs* or *text* only — never a calculated result (golden rule 1).
import { z } from "zod";

const reason = z.string().min(1).describe("One short sentence the project manager can read: why this suggestion.");
const projectType = z.enum(["web", "mobile", "desktop", "embedded", "other"]);

// ── 6.1 FP counting assistant ──────────────────────────────────────────────
export const fpSuggestRequest = z.object({
  description: z.string().trim().min(20, "Describe the project in at least a sentence or two.").max(6000),
  type: projectType,
  existingItems: z.array(z.string().max(200)).max(200).default([]),
});
export type FPSuggestRequest = z.infer<typeof fpSuggestRequest>;

export const fpSuggestOutput = z.object({
  items: z
    .array(
      z.object({
        name: z.string().min(1).max(120),
        type: z.enum(["EI", "EO", "EQ", "ILF", "EIF"]),
        complexity: z.enum(["simple", "average", "complex"]),
        reason,
      }),
    )
    .min(1)
    .max(60),
  gscSuggestions: z
    .array(
      z.object({
        index: z.number().int().min(0).max(13).describe("0-based index of the general system characteristic (0 = data communications … 13 = facilitate change)."),
        rating: z.number().int().min(0).max(5),
        reason,
      }),
    )
    .max(14),
  assumptions: z.array(z.string().min(1)).max(10),
});
export type FPSuggestOutput = z.infer<typeof fpSuggestOutput>;

export const moduleSuggestRequest = z.object({
  description: z.string().trim().min(20).max(6000),
  type: projectType,
  existingModules: z.array(z.string().max(200)).max(100).default([]),
});
export type ModuleSuggestRequest = z.infer<typeof moduleSuggestRequest>;

export const moduleSuggestOutput = z.object({
  modules: z.array(z.object({ name: z.string().min(1).max(80), reason })).min(1).max(15),
});
export type ModuleSuggestOutput = z.infer<typeof moduleSuggestOutput>;

// ── 6.2 Risk assistant ─────────────────────────────────────────────────────
const riskCategory = z.enum(["PS", "BU", "CU", "PD", "DE", "TE", "ST"]);

export const risksSuggestRequest = z.object({
  description: z.string().trim().min(20).max(6000),
  type: projectType,
  currency: z.enum(["INR", "USD"]),
  laborRatePerPM: z.number().nonnegative(),
  agreedEffortPM: z.number().nullable(),
  cpmDuration: z.string().nullable(), // e.g. "42 weeks (9.7 months)"
  cocomoTdevMonths: z.number().nullable(),
  teamSize: z.number().nullable(),
  existingRiskTitles: z.array(z.string().max(300)).max(100).default([]),
});
export type RisksSuggestRequest = z.infer<typeof risksSuggestRequest>;

export const risksSuggestOutput = z.object({
  risks: z
    .array(
      z.object({
        title: z.string().min(1).max(160),
        category: riskCategory,
        probability: z.number().min(0).max(1),
        impactLevel: z.number().int().min(1).max(4).describe("1 catastrophic, 2 critical, 3 marginal, 4 negligible"),
        costImpactEstimate: z.number().nonnegative().describe("Rough cost if the risk occurs, in the project's currency."),
        reason,
      }),
    )
    .min(1)
    .max(10),
});
export type RisksSuggestOutput = z.infer<typeof risksSuggestOutput>;

export const rmmmDraftRequest = z.object({
  risk: z.object({
    title: z.string().min(1).max(300),
    category: riskCategory,
    probability: z.number().min(0).max(1),
    impactLevel: z.number().int().min(1).max(4),
    costImpact: z.number().nonnegative(),
    exposure: z.number().nonnegative(),
  }),
  project: z.object({ name: z.string().max(200), description: z.string().max(6000), type: projectType, currency: z.enum(["INR", "USD"]) }),
});
export type RMMMDraftRequest = z.infer<typeof rmmmDraftRequest>;

export const rmmmDraftOutput = z.object({
  mitigation: z.string().min(1),
  monitoring: z.string().min(1),
  management: z.string().min(1),
});
export type RMMMDraftOutput = z.infer<typeof rmmmDraftOutput>;

// ── 6.3 Status explainer ───────────────────────────────────────────────────
export const explainStatusRequest = z.object({
  projectName: z.string().max(200),
  currency: z.enum(["INR", "USD"]),
  statusDate: z.string().nullable(),
  /** Already-formatted figures from the formulas, e.g. { SPI: "0.85", CV: "−₹1,00,000" }. */
  eva: z.record(z.string(), z.string()),
  criticalPathTasks: z.array(z.object({ id: z.string(), name: z.string(), percentComplete: z.number() })).max(100),
  tasksWithSlack: z.array(z.object({ id: z.string(), name: z.string(), slack: z.string() })).max(100),
  notableRisks: z.array(z.object({ title: z.string(), status: z.string(), exposure: z.string() })).max(30),
});
export type ExplainStatusRequest = z.infer<typeof explainStatusRequest>;

export const explainStatusOutput = z.object({
  headline: z.string().min(1).max(140),
  summary: z.string().min(1),
  causes: z.array(z.string().min(1)).max(6),
  recommendations: z.array(z.string().min(1)).max(6),
});
export type ExplainStatusOutput = z.infer<typeof explainStatusOutput>;

// ── 6.4 Report summary ─────────────────────────────────────────────────────
export const reportSummaryRequest = z.object({
  /** Compact snapshot of computed results; values are pre-formatted strings. */
  project: z.record(z.string(), z.unknown()),
});
export type ReportSummaryRequest = z.infer<typeof reportSummaryRequest>;

export const reportSummaryOutput = z.object({
  executiveSummary: z.string().min(1),
  keyFindings: z.array(z.string().min(1)).max(8),
  recommendations: z.array(z.string().min(1)).max(8),
});
export type ReportSummaryOutput = z.infer<typeof reportSummaryOutput>;
