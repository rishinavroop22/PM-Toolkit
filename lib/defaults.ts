import type { EMKey, EstimationData, Project, Rating, SFKey, ScheduleData } from "./types";
import { newId, nowISO } from "./utils";

export const SF_KEYS: SFKey[] = ["PREC", "FLEX", "RESL", "TEAM", "PMAT"];
export const EM_KEYS: EMKey[] = [
  "RELY", "DATA", "CPLX", "RUSE", "DOCU", "TIME", "STOR", "PVOL",
  "ACAP", "PCAP", "PCON", "APEX", "PLEX", "LTEX", "TOOL", "SITE", "SCED",
];

export const DEFAULT_FP_PER_PM = 6.5;
export const DEFAULT_LOC_PER_PM = 450;

export function nominalScaleFactors(): Record<SFKey, Rating> {
  return Object.fromEntries(SF_KEYS.map((k) => [k, "N"])) as Record<SFKey, Rating>;
}

export function nominalEffortMultipliers(): Record<EMKey, Rating> {
  return Object.fromEntries(EM_KEYS.map((k) => [k, "N"])) as Record<EMKey, Rating>;
}

export function emptyEstimation(): EstimationData {
  return {
    fp: { items: [], gsc: Array(14).fill(0), fpPerPM: DEFAULT_FP_PER_PM },
    loc: { modules: [], locPerPM: DEFAULT_LOC_PER_PM },
    cocomo: {
      mode: "post-architecture",
      useLocFromModule: true,
      scaleFactors: nominalScaleFactors(),
      effortMultipliers: nominalEffortMultipliers(),
    },
  };
}

export function emptySchedule(): ScheduleData {
  return { tasks: [], evaMode: "fromTasks", evaRule: "linear" };
}

export interface NewProjectInput {
  name: string;
  description?: string;
  client?: string;
  type?: Project["type"];
  currency?: Project["currency"];
  laborRatePerPM?: number;
  startDate?: string;
  durationUnit?: Project["durationUnit"];
}

export function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createEmptyProject(input: NewProjectInput): Project {
  const now = nowISO();
  return {
    id: newId("p_"),
    name: input.name.trim() || "Untitled project",
    description: input.description ?? "",
    client: input.client,
    type: input.type ?? "web",
    currency: input.currency ?? "INR",
    laborRatePerPM: input.laborRatePerPM ?? 60000,
    startDate: input.startDate ?? todayISODate(),
    durationUnit: input.durationUnit ?? "weeks",
    createdAt: now,
    updatedAt: now,
    estimation: emptyEstimation(),
    schedule: emptySchedule(),
    risks: [],
    riskCutoff: 0,
  };
}
