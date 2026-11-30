// Metrics — SPEC §5.4.
import type { Baseline, ProjectMetricsInput } from "../types";
import { safeDiv, sum } from "./util";

/** DRE = E / (E + D) */
export function dre(errorsBefore: number, defectsAfter: number): number {
  return safeDiv(errorsBefore, errorsBefore + defectsAfter);
}

/** Phase DRE_i = E_i / (E_i + E_{i+1}); one value per phase except the last. */
export function phaseDRE(phaseErrors: readonly number[]): number[] {
  return phaseErrors.slice(0, -1).map((e, i) => safeDiv(e, e + phaseErrors[i + 1]));
}

export interface MetricsResult {
  dre: number;
  phaseDRE: number[];
  size: {
    kloc: number;
    errorsPerKLOC: number;
    defectsPerKLOC: number;
    costPerLOC: number;
    costPerKLOC: number;
    docPagesPerKLOC: number;
    errorsPerPM: number;
    locPerPM: number;
  };
  fn: {
    fp: number;
    errorsPerFP: number;
    defectsPerFP: number;
    costPerFP: number;
    docPagesPerFP: number;
    fpPerPM: number;
  };
}

/** `fp` defaults to the input's actualFP, else the estimated FP passed by the caller. */
export function computeMetrics(m: ProjectMetricsInput, estimatedFP?: number): MetricsResult {
  const E = m.errorsBeforeRelease;
  const D = m.defectsAfterRelease;
  const kloc = m.actualLOC / 1000;
  const fp = m.actualFP ?? estimatedFP ?? NaN;
  const docs = m.docPages ?? NaN;
  return {
    dre: dre(E, D),
    phaseDRE: m.phaseErrors && m.phaseErrors.length > 1 ? phaseDRE(m.phaseErrors) : [],
    size: {
      kloc,
      errorsPerKLOC: safeDiv(E, kloc),
      defectsPerKLOC: safeDiv(D, kloc),
      costPerLOC: safeDiv(m.actualCost, m.actualLOC),
      costPerKLOC: safeDiv(m.actualCost, kloc),
      docPagesPerKLOC: safeDiv(docs, kloc),
      errorsPerPM: safeDiv(E, m.actualEffortPM),
      locPerPM: safeDiv(m.actualLOC, m.actualEffortPM),
    },
    fn: {
      fp,
      errorsPerFP: safeDiv(E, fp),
      defectsPerFP: safeDiv(D, fp),
      costPerFP: safeDiv(m.actualCost, fp),
      docPagesPerFP: safeDiv(docs, fp),
      fpPerPM: safeDiv(fp, m.actualEffortPM),
    },
  };
}

/** % deviation of actual from estimate: (actual − estimate) / estimate × 100. */
export function deviationPct(estimate: number, actual: number): number {
  return safeDiv(actual - estimate, estimate) * 100;
}

export interface EstimateVsActual {
  label: string;
  estimate: number;
  actual: number;
  deviationPct: number;
}

export function estimateVsActual(
  est: { effortPM: number; cost: number; size: number },
  m: ProjectMetricsInput,
): EstimateVsActual[] {
  return [
    { label: "Effort (PM)", estimate: est.effortPM, actual: m.actualEffortPM },
    { label: "Cost", estimate: est.cost, actual: m.actualCost },
    { label: "Size (LOC)", estimate: est.size, actual: m.actualLOC },
  ].map((r) => ({ ...r, deviationPct: deviationPct(r.estimate, r.actual) }));
}

export function baselineFromMetrics(
  projectName: string,
  r: MetricsResult,
  date = new Date().toISOString(),
): Omit<Baseline, "id"> {
  const finite = (x: number) => (Number.isFinite(x) ? x : undefined);
  return {
    projectName,
    date,
    locPerPM: r.size.locPerPM,
    fpPerPM: finite(r.fn.fpPerPM),
    costPerFP: finite(r.fn.costPerFP),
    errorsPerKLOC: r.size.errorsPerKLOC,
    defectsPerKLOC: r.size.defectsPerKLOC,
    dre: r.dre,
  };
}

export interface BaselineAverages {
  count: number;
  locPerPM: number;
  fpPerPM: number; // NaN if no baseline has FP data
  costPerFP: number;
  errorsPerKLOC: number;
  defectsPerKLOC: number;
  dre: number;
}

/** Averages across baselines; optional fields average only the baselines that have them. */
export function baselineAverages(baselines: readonly Baseline[]): BaselineAverages {
  const avg = (xs: (number | undefined)[]) => {
    const v = xs.filter((x): x is number => x !== undefined && Number.isFinite(x));
    return v.length ? sum(v) / v.length : NaN;
  };
  return {
    count: baselines.length,
    locPerPM: avg(baselines.map((b) => b.locPerPM)),
    fpPerPM: avg(baselines.map((b) => b.fpPerPM)),
    costPerFP: avg(baselines.map((b) => b.costPerFP)),
    errorsPerKLOC: avg(baselines.map((b) => b.errorsPerKLOC)),
    defectsPerKLOC: avg(baselines.map((b) => b.defectsPerKLOC)),
    dre: avg(baselines.map((b) => b.dre)),
  };
}
