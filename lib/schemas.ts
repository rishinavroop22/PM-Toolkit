// Zod schemas for importing a project JSON file (SPEC §4: "Import project (JSON, Zod-validated)").
import { z } from "zod";

const rating = z.enum(["VL", "L", "N", "H", "VH", "XH"]);
const nonNeg = z.number().finite().min(0);
const sfKey = z.enum(["PREC", "FLEX", "RESL", "TEAM", "PMAT"]);
const emKey = z.enum([
  "RELY", "DATA", "CPLX", "RUSE", "DOCU", "TIME", "STOR", "PVOL",
  "ACAP", "PCAP", "PCON", "APEX", "PLEX", "LTEX", "TOOL", "SITE", "SCED",
]);
const level3 = <T extends z.ZodTypeAny>(v: T) =>
  z.object({ simple: v, medium: v, difficult: v });
const ucpLevel = z.object({ simple: nonNeg, average: nonNeg, complex: nonNeg });

const fpItem = z.object({
  id: z.string(),
  name: z.string().min(1),
  type: z.enum(["EI", "EO", "EQ", "ILF", "EIF"]),
  complexity: z.enum(["simple", "average", "complex"]),
  source: z.enum(["manual", "ai"]),
  approved: z.boolean(),
  reason: z.string().optional(),
});

type DecisionNodeShape = {
  id: string;
  label: string;
  kind: "decision" | "chance" | "leaf";
  probability?: number;
  cost?: number;
  children: DecisionNodeShape[];
};
const decisionNode: z.ZodType<DecisionNodeShape> = z.lazy(() =>
  z.object({
    id: z.string(),
    label: z.string(),
    kind: z.enum(["decision", "chance", "leaf"]),
    probability: z.number().min(0).max(1).optional(),
    cost: nonNeg.optional(),
    children: z.array(decisionNode),
  }),
);

const estimation = z.object({
  fp: z.object({
    items: z.array(fpItem),
    gsc: z.array(z.number().int().min(0).max(5)).length(14),
    fpPerPM: z.number().positive(),
  }),
  loc: z.object({
    modules: z.array(
      z.object({ id: z.string(), name: z.string(), opt: nonNeg, likely: nonNeg, pess: nonNeg }),
    ),
    locPerPM: z.number().positive(),
  }),
  cocomo: z.object({
    mode: z.enum(["post-architecture", "application-composition"]),
    ksloc: nonNeg.optional(),
    useLocFromModule: z.boolean(),
    scaleFactors: z.record(sfKey, rating),
    effortMultipliers: z.record(emKey, rating),
    objectPoints: z
      .object({
        screens: level3(nonNeg),
        reports: level3(nonNeg),
        components3GL: nonNeg,
        reusePct: z.number().min(0).max(100),
        productivity: rating,
      })
      .optional(),
  }),
  softwareEquation: z.object({ loc: nonNeg, B: nonNeg, P: z.number().positive() }).optional(),
  ucp: z
    .object({
      useCases: ucpLevel,
      actors: ucpLevel,
      technical: z.array(z.number().min(0).max(5)).length(13),
      environmental: z.array(z.number().min(0).max(5)).length(8),
      hoursPerUCP: z.number().positive(),
      hoursPerPM: z.number().positive(),
    })
    .optional(),
  oo: z
    .object({
      keyClasses: nonNeg,
      uiType: z.enum(["none", "text", "gui", "complexGui"]),
      personDaysPerClass: z.number().positive(),
      daysPerPM: z.number().positive(),
    })
    .optional(),
  makeBuy: decisionNode.optional(),
  agreed: z
    .object({ effortPM: nonNeg, method: z.enum(["average", "fp", "loc", "cocomo", "sweq", "ucp", "oo", "custom"]) })
    .optional(),
});

const task = z.object({
  id: z.string(),
  name: z.string(),
  duration: nonNeg,
  dependsOn: z.array(z.string()),
  assignee: z.string().optional(),
  phase: z.enum(["planning", "analysis", "design", "coding", "testing", "deployment"]),
  budget: nonNeg,
  actualCost: nonNeg,
  percentComplete: z.number().min(0).max(100),
});

const riskStatus = z.enum(["open", "monitoring", "occurred", "closed"]);
const risk = z.object({
  id: z.string(),
  title: z.string(),
  category: z.enum(["PS", "BU", "CU", "PD", "DE", "TE", "ST"]),
  probability: z.number().min(0).max(1),
  costImpact: nonNeg,
  impactLevel: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  status: riskStatus,
  statusHistory: z.array(z.object({ status: riskStatus, at: z.string() })).optional(),
  rmmm: z.object({ mitigation: z.string(), monitoring: z.string(), management: z.string() }),
  rmmmSource: z.literal("ai").optional(),
  source: z.enum(["manual", "ai"]),
  approved: z.boolean(),
  reason: z.string().optional(),
});

const aiText = z.object({
  text: z.string(),
  generatedAt: z.string(),
  edited: z.boolean(),
  headline: z.string().optional(),
  points: z.array(z.object({ title: z.string(), items: z.array(z.string()) })).optional(),
  basis: z.string().optional(),
});

export const projectSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  client: z.string().optional(),
  type: z.enum(["web", "mobile", "desktop", "embedded", "other"]),
  currency: z.enum(["INR", "USD"]),
  laborRatePerPM: nonNeg,
  startDate: z.string(),
  durationUnit: z.enum(["days", "weeks"]),
  createdAt: z.string(),
  updatedAt: z.string(),
  estimation,
  schedule: z.object({
    tasks: z.array(task),
    statusDate: z.string().optional(),
    evaMode: z.enum(["manual", "fromTasks"]),
    evaManual: z.object({ BAC: nonNeg, BCWS: nonNeg, BCWP: nonNeg, ACWP: nonNeg }).optional(),
    evaRule: z.enum(["linear", "zeroHundred"]),
  }),
  risks: z.array(risk),
  riskCutoff: z.number().int().min(0),
  riskSort: z.enum(["exposure", "pressman"]).optional(),
  metrics: z
    .object({
      errorsBeforeRelease: nonNeg,
      defectsAfterRelease: nonNeg,
      actualLOC: nonNeg,
      actualFP: nonNeg.optional(),
      actualEffortPM: nonNeg,
      actualCost: nonNeg,
      docPages: nonNeg.optional(),
      people: nonNeg.optional(),
      phaseErrors: z.array(nonNeg).optional(),
    })
    .optional(),
  aiNotes: z
    .object({ statusExplanation: aiText.optional(), reportSummary: aiText.optional() })
    .optional(),
});

/** Export file envelope: { format, version, project }. A bare project object is accepted too. */
export const projectFileSchema = z.union([
  z.object({ format: z.literal("pm-toolkit-project"), version: z.number(), project: projectSchema }),
  projectSchema,
]);
