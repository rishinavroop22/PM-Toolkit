// Compare & agree (reconciling estimates) — SPEC §5.1h.
import type { EstimationMethod } from "../types";
import { safeDiv, sum } from "./util";

export const SPREAD_WARNING_PCT = 20;

export interface MethodEstimate {
  method: string; // "fp" | "loc" | "cocomo" | "sweq" | "ucp" | "oo" | "appcomp" …
  label: string;
  effortPM: number;
}

export interface ReconcileResult {
  estimates: MethodEstimate[]; // only methods with usable data
  mean: number;
  min: number;
  max: number;
  spreadPct: number; // (max − min) / mean × 100
  warning: boolean; // spread > 20%
}

export function reconcile(all: readonly MethodEstimate[]): ReconcileResult {
  const estimates = all.filter((e) => Number.isFinite(e.effortPM) && e.effortPM > 0);
  if (estimates.length === 0) return { estimates, mean: NaN, min: NaN, max: NaN, spreadPct: NaN, warning: false };
  const values = estimates.map((e) => e.effortPM);
  const mean = sum(values) / values.length;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spreadPct = safeDiv(max - min, mean) * 100;
  return { estimates, mean, min, max, spreadPct, warning: spreadPct > SPREAD_WARNING_PCT };
}

/** The agreed effort for the chosen method (average, one method, or a custom value). */
export function agreedEffort(
  method: EstimationMethod,
  result: ReconcileResult,
  customPM?: number,
): number {
  if (method === "average") return result.mean;
  if (method === "custom") return customPM ?? NaN;
  return result.estimates.find((e) => e.method === method)?.effortPM ?? NaN;
}

/** Base cost = agreed effort × labour rate. */
export function baseCost(agreedPM: number, laborRatePerPM: number): number {
  return agreedPM * laborRatePerPM;
}
