// Quote and schedule sanity check — SPEC §5.5 (quote card).
import type { DurationUnit } from "../types";
import { compressSchedule, type CompressionResult } from "./softwareEquation";
import { safeDiv } from "./util";

/** Calendar conversion: 1 month = 365.25 / 12 days = 365.25 / 7 / 12 weeks. */
export const UNITS_PER_MONTH: Record<DurationUnit, number> = {
  days: 365.25 / 12,
  weeks: 365.25 / 7 / 12,
};

export function toMonths(duration: number, unit: DurationUnit): number {
  return safeDiv(duration, UNITS_PER_MONTH[unit]);
}

export interface QuoteResult {
  baseCost: number; // agreed effort × labour rate
  contingency: number; // Σ RE of managed risks
  quote: number; // base cost + contingency
}

/** Quote = base cost + risk contingency. */
export function computeQuote(baseCost: number, contingency: number): QuoteResult {
  return { baseCost, contingency, quote: baseCost + contingency };
}

export interface ScheduleCheck {
  cpmMonths: number;
  tdev: number;
  /** CPM duration / TDEV — below 1 means the plan is compressed against COCOMO's nominal schedule. */
  ratio: number;
  shorter: boolean;
  /** Effort penalty if the CPM duration is held (SPEC §5.2e, E_new = E / ratio⁴). */
  compression: CompressionResult;
}

/** Compare the CPM plan with the COCOMO-II nominal schedule (TDEV, months). */
export function checkSchedule(cpmDuration: number, unit: DurationUnit, tdev: number, nominalEffortPM: number): ScheduleCheck {
  const cpmMonths = toMonths(cpmDuration, unit);
  const ratio = safeDiv(cpmMonths, tdev);
  return {
    cpmMonths,
    tdev,
    ratio,
    shorter: Number.isFinite(ratio) && ratio < 1,
    compression: compressSchedule(nominalEffortPM, ratio),
  };
}
