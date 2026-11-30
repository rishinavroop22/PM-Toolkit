// Putnam's Software Equation (as in Pressman) — SPEC §5.1d — and the schedule
// compression what-if built on the same E ∝ 1/t⁴ relationship — SPEC §5.2e.
import { safeDiv } from "./util";

/** Guidance for P, the productivity parameter. */
export const P_GUIDANCE: { label: string; value: number }[] = [
  { label: "Real-time embedded", value: 2000 },
  { label: "Telecom / systems software", value: 10000 },
  { label: "Scientific software", value: 12000 },
  { label: "Business systems", value: 28000 },
];

/** Guidance for B, the special-skills factor: ≈0.16 for 5–15 KLOC rising to ≈0.39 above 70 KLOC. */
export function suggestB(loc: number): number {
  const kloc = loc / 1000;
  if (kloc <= 15) return 0.16;
  if (kloc >= 70) return 0.39;
  return 0.16 + ((kloc - 15) / (70 - 15)) * (0.39 - 0.16);
}

export interface SoftwareEquationResult {
  tMinMonths: number; // 8.14 × (LOC / P)^0.43
  tYears: number;
  effortPM: number; // 180 × B × t³ (t in years)
  warnings: string[];
}

export function computeSoftwareEquation(input: { loc: number; B: number; P: number }): SoftwareEquationResult {
  const ratio = safeDiv(input.loc, input.P);
  const tMinMonths = 8.14 * Math.pow(ratio, 0.43);
  const tYears = tMinMonths / 12;
  const effortPM = 180 * input.B * Math.pow(tYears, 3);
  const warnings: string[] = [];
  if (Number.isFinite(tMinMonths) && tMinMonths <= 6)
    warnings.push("t_min is 6 months or less — the minimum-time equation is only valid above 6 months.");
  if (Number.isFinite(effortPM) && effortPM < 20)
    warnings.push("Effort is under 20 PM — the effort equation is only valid for E ≥ 20 PM.");
  return { tMinMonths, tYears, effortPM, warnings };
}

// ── Schedule compression what-if ──

/** Compressing beyond this (t_new < 75% of nominal) is the "impossible region". */
export const MAX_COMPRESSION = 0.25;

export interface CompressionResult {
  ratio: number; // t_new / t_nominal
  compressionPct: number; // positive = compressed, negative = stretched
  multiplier: number; // (t_nominal / t_new)^4
  effortNew: number; // E_nominal × multiplier
  impossible: boolean;
}

/** E_new = E_nominal × (t_nominal / t_new)⁴. `ratio` is t_new / t_nominal (0.8 = compress by 20%). */
export function compressSchedule(effortNominal: number, ratio: number): CompressionResult {
  const multiplier = Math.pow(safeDiv(1, ratio), 4);
  return {
    ratio,
    compressionPct: (1 - ratio) * 100,
    multiplier,
    effortNew: effortNominal * multiplier,
    impossible: ratio < 1 - MAX_COMPRESSION,
  };
}
