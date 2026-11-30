// Risk management — SPEC §5.3.
import type { Risk, RiskCategory } from "../types";
import { sum } from "./util";

export const RISK_CATEGORIES: Record<RiskCategory, string> = {
  PS: "Product size",
  BU: "Business impact",
  CU: "Customer characteristics",
  PD: "Process definition",
  DE: "Development environment",
  TE: "Technology to be built",
  ST: "Staff size & experience",
};

export const IMPACT_LEVELS: Record<1 | 2 | 3 | 4, string> = {
  1: "Catastrophic",
  2: "Critical",
  3: "Marginal",
  4: "Negligible",
};

type RiskLike = Pick<Risk, "id" | "probability" | "costImpact" | "impactLevel" | "approved">;

/** RE = probability × cost impact */
export function riskExposure(r: Pick<Risk, "probability" | "costImpact">): number {
  return r.probability * r.costImpact;
}

export type RiskSort = "exposure" | "pressman";

/**
 * Sort a copy of the risks. "exposure": RE descending. "pressman": probability descending, then
 * impact (1 catastrophic first). Ties keep input order.
 */
export function sortRisks<T extends RiskLike>(risks: readonly T[], mode: RiskSort = "exposure"): T[] {
  const indexed = risks.map((r, i) => ({ r, i }));
  indexed.sort((a, b) => {
    const d =
      mode === "exposure"
        ? riskExposure(b.r) - riskExposure(a.r)
        : b.r.probability - a.r.probability || a.r.impactLevel - b.r.impactLevel;
    return d || a.i - b.i;
  });
  return indexed.map((x) => x.r);
}

export interface ExposureResult<T> {
  sorted: T[];
  managed: T[]; // above the cutoff → full RMMM
  watched: T[]; // below the cutoff
  managedExposure: number; // Σ RE above the cutoff → contingency
  totalExposure: number; // Σ RE of all counted risks
}

/**
 * Splits counted (approved) risks at the cutoff. `cutoff` = number of risks above the line in the
 * sorted table. Unapproved AI suggestions never count (SPEC §6 golden rule 2).
 */
export function computeExposure<T extends RiskLike>(
  risks: readonly T[],
  cutoff: number,
  mode: RiskSort = "exposure",
): ExposureResult<T> {
  const sorted = sortRisks(risks.filter((r) => r.approved), mode);
  const n = Math.max(0, Math.min(cutoff, sorted.length));
  const managed = sorted.slice(0, n);
  const watched = sorted.slice(n);
  return {
    sorted,
    managed,
    watched,
    managedExposure: sum(managed.map(riskExposure)),
    totalExposure: sum(sorted.map(riskExposure)),
  };
}

/** Risk matrix: 5 probability bands (0–20 %, …, 80–100 %) × 4 impact levels. */
export function probabilityBand(p: number): 0 | 1 | 2 | 3 | 4 {
  return Math.min(4, Math.max(0, Math.floor(p * 5))) as 0 | 1 | 2 | 3 | 4;
}

export const PROBABILITY_BANDS = ["0–20%", "20–40%", "40–60%", "60–80%", "80–100%"];

/** Heat level 0–4 for a matrix cell (higher band and more severe impact → hotter). */
export function cellHeat(band: number, impactLevel: 1 | 2 | 3 | 4): number {
  const severity = 4 - impactLevel; // 3 catastrophic … 0 negligible
  return Math.round(((band + 1) * (severity + 1) - 1) / 19 * 4);
}
