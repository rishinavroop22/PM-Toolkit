// Function Points — SPEC §5.1a (IFPUG-style, as in Pressman ch. 33).
import type { FPComplexity, FPItem, FPType } from "../types";
import { safeDiv, sum } from "./util";

export const FP_TYPES: FPType[] = ["EI", "EO", "EQ", "ILF", "EIF"];
export const FP_COMPLEXITIES: FPComplexity[] = ["simple", "average", "complex"];

export const FP_WEIGHTS: Record<FPType, Record<FPComplexity, number>> = {
  EI: { simple: 3, average: 4, complex: 6 },
  EO: { simple: 4, average: 5, complex: 7 },
  EQ: { simple: 3, average: 4, complex: 6 },
  ILF: { simple: 7, average: 10, complex: 15 },
  EIF: { simple: 5, average: 7, complex: 10 },
};

export const FP_TYPE_LABELS: Record<FPType, string> = {
  EI: "External inputs",
  EO: "External outputs",
  EQ: "External inquiries",
  ILF: "Internal logical files",
  EIF: "External interface files",
};

/** The 14 general system characteristics, each rated 0 (no influence) – 5 (essential). */
export const GSC: { name: string; help: string }[] = [
  { name: "Data communications", help: "How much the application communicates over networks." },
  { name: "Distributed data processing", help: "Whether processing or data is spread across components or machines." },
  { name: "Performance", help: "How strict response-time or throughput requirements are." },
  { name: "Heavily used configuration", help: "Whether it runs on hardware that is already heavily loaded." },
  { name: "Transaction rate", help: "How high the volume of transactions is." },
  { name: "Online data entry", help: "Share of data entered interactively." },
  { name: "End-user efficiency", help: "Design effort spent on usability and user productivity." },
  { name: "Online update", help: "How many internal files are updated online." },
  { name: "Complex processing", help: "Extensive logic, maths, exception handling or security processing." },
  { name: "Reusability", help: "Whether the code is designed to be reused elsewhere." },
  { name: "Installation ease", help: "Effort spent on conversion and installation." },
  { name: "Operational ease", help: "Start-up, backup and recovery automation." },
  { name: "Multiple sites", help: "Designed for installation at multiple sites or organisations." },
  { name: "Facilitate change", help: "Designed so users can easily change it (queries, parameters)." },
];

export interface FPRow {
  type: FPType;
  counts: Record<FPComplexity, number>;
  weighted: number; // Σ count × weight for this type
}

/** Only approved items count (SPEC §6 golden rule 2: unapproved AI suggestions are excluded). */
export function countedItems(items: readonly FPItem[]): FPItem[] {
  return items.filter((i) => i.approved);
}

/** Count × weight table built from individual items. */
export function fpTable(items: readonly FPItem[]): FPRow[] {
  const counted = countedItems(items);
  return FP_TYPES.map((type) => {
    const counts: Record<FPComplexity, number> = { simple: 0, average: 0, complex: 0 };
    for (const i of counted) if (i.type === type) counts[i.complexity] += 1;
    const weighted = sum(FP_COMPLEXITIES.map((c) => counts[c] * FP_WEIGHTS[type][c]));
    return { type, counts, weighted };
  });
}

/** UFP = Σ count × weight */
export function unadjustedFP(items: readonly FPItem[]): number {
  return sum(fpTable(items).map((r) => r.weighted));
}

/** VAF = 0.65 + 0.01 × ΣFi */
export function valueAdjustmentFactor(gsc: readonly number[]): { sumFi: number; vaf: number } {
  const sumFi = sum(gsc);
  return { sumFi, vaf: 0.65 + 0.01 * sumFi };
}

/** FP = UFP × VAF (from a known UFP and ΣFi, e.g. textbook examples). */
export function adjustedFP(ufp: number, sumFi: number): number {
  return ufp * (0.65 + 0.01 * sumFi);
}

export interface FPResult {
  rows: FPRow[];
  ufp: number;
  sumFi: number;
  vaf: number;
  fp: number;
  effortPM: number; // FP / fpPerPM
  cost: number; // effort × labour rate
  costPerFP: number; // cost / FP
}

export function computeFP(input: {
  items: readonly FPItem[];
  gsc: readonly number[];
  fpPerPM: number;
  laborRatePerPM: number;
}): FPResult {
  const rows = fpTable(input.items);
  const ufp = sum(rows.map((r) => r.weighted));
  const { sumFi, vaf } = valueAdjustmentFactor(input.gsc);
  const fp = ufp * vaf;
  const effortPM = safeDiv(fp, input.fpPerPM);
  const cost = effortPM * input.laborRatePerPM;
  const costPerFP = safeDiv(cost, fp);
  return { rows, ufp, sumFi, vaf, fp, effortPM, cost, costPerFP };
}
