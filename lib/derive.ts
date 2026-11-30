// Derived results for a project: calls the pure calc functions with the project's inputs.
// Shared by module pages, and later by the Overview and Report. No React imports.
import type { Baseline, Project } from "./types";
import { computeFP, type FPResult } from "./calc/fp";
import { computeLOC, type LOCResult } from "./calc/loc";
import {
  computeApplicationComposition,
  computePostArchitecture,
  type AppCompositionResult,
  type PostArchResult,
} from "./calc/cocomo";
import { computeSoftwareEquation, type SoftwareEquationResult } from "./calc/softwareEquation";
import { computeUCP } from "./calc/ucp";
import { computeOO } from "./calc/oo";
import { agreedEffort, reconcile, type MethodEstimate, type ReconcileResult } from "./calc/reconcile";
import { computeCPM, dateToOffset, type CPMResult } from "./calc/cpm";
import { computeEVA, evaFromTasks, type EVAResult } from "./calc/eva";
import { computeExposure, type ExposureResult } from "./calc/risk";
import { baselineAverages, computeMetrics, type BaselineAverages, type MetricsResult } from "./calc/metrics";
import { checkSchedule, computeQuote, type QuoteResult, type ScheduleCheck } from "./calc/quote";
import type { Risk } from "./types";

export interface EstimationDerived {
  fp: FPResult | null;
  loc: LOCResult | null;
  ksloc: number;
  cocomo: { kind: "post"; result: PostArchResult } | { kind: "app"; result: AppCompositionResult } | null;
  cocomoError: string | null;
  sweq: SoftwareEquationResult | null;
  methods: (MethodEstimate & { excluded?: string })[];
  reconcile: ReconcileResult;
  agreedPM: number; // NaN until the manager agrees an estimate
  baseCost: number;
}

export function deriveEstimation(p: Project): EstimationDerived {
  const e = p.estimation;
  const rate = p.laborRatePerPM;

  const fp = e.fp.items.some((i) => i.approved) ? computeFP({ ...e.fp, laborRatePerPM: rate }) : null;
  const loc = e.loc.modules.length ? computeLOC({ ...e.loc, laborRatePerPM: rate }) : null;
  const ksloc = e.cocomo.useLocFromModule ? (loc?.totalLOC ?? 0) / 1000 : (e.cocomo.ksloc ?? 0);

  let cocomo: EstimationDerived["cocomo"] = null;
  let cocomoError: string | null = null;
  try {
    if (e.cocomo.mode === "post-architecture") {
      if (ksloc > 0)
        cocomo = {
          kind: "post",
          result: computePostArchitecture({
            ksloc,
            scaleFactors: e.cocomo.scaleFactors,
            effortMultipliers: e.cocomo.effortMultipliers,
          }),
        };
    } else if (e.cocomo.objectPoints) {
      const r = computeApplicationComposition(e.cocomo.objectPoints);
      if (r.op > 0) cocomo = { kind: "app", result: r };
    }
  } catch (err) {
    cocomoError = err instanceof Error ? err.message : String(err);
  }

  const sweq = e.softwareEquation && e.softwareEquation.loc > 0 ? computeSoftwareEquation(e.softwareEquation) : null;

  const methods: EstimationDerived["methods"] = [];
  if (fp) methods.push({ method: "fp", label: "Function points", effortPM: fp.effortPM });
  if (loc) methods.push({ method: "loc", label: "LOC (three-point)", effortPM: loc.effortPM });
  if (cocomo)
    methods.push({
      method: "cocomo",
      label: cocomo.kind === "post" ? "COCOMO-II" : "COCOMO-II (object points)",
      effortPM: cocomo.kind === "post" ? cocomo.result.pm : cocomo.result.effortPM,
    });
  if (sweq)
    methods.push({
      method: "sweq",
      label: "Software equation",
      effortPM: sweq.effortPM,
      excluded: sweq.warnings.length ? "Outside the equation's valid range" : undefined,
    });
  if (e.ucp) {
    const u = computeUCP(e.ucp);
    if (u.ucp > 0) methods.push({ method: "ucp", label: "Use case points", effortPM: u.effortPM });
  }
  if (e.oo && e.oo.keyClasses > 0) methods.push({ method: "oo", label: "OO (Lorenz & Kidd)", effortPM: computeOO(e.oo).effortPM });

  const rec = reconcile(methods.filter((m) => !m.excluded));
  const agreedPM = e.agreed
    ? e.agreed.method === "custom"
      ? e.agreed.effortPM
      : agreedEffort(e.agreed.method, rec)
    : NaN;

  return {
    fp,
    loc,
    ksloc,
    cocomo,
    cocomoError,
    sweq,
    methods,
    reconcile: rec,
    agreedPM,
    baseCost: agreedPM * rate,
  };
}

export interface ScheduleDerived {
  cpm: CPMResult;
  statusT: number; // duration units from start to status date
  eva: EVAResult | null;
}

export function deriveSchedule(p: Project): ScheduleDerived {
  const s = p.schedule;
  const cpm = computeCPM(s.tasks);
  const statusT = s.statusDate ? dateToOffset(p.startDate, s.statusDate, p.durationUnit) : 0;
  let eva: EVAResult | null = null;
  if (s.evaMode === "manual") {
    if (s.evaManual && s.evaManual.BAC > 0) eva = computeEVA(s.evaManual);
  } else if (cpm.ok && s.tasks.length) {
    eva = computeEVA(evaFromTasks(s.tasks, cpm.tasks, statusT, s.evaRule));
  }
  return { cpm, statusT, eva };
}

export function deriveRisks(p: Project): ExposureResult<Risk> {
  return computeExposure(p.risks, p.riskCutoff, p.riskSort ?? "exposure");
}

export function deriveMetrics(p: Project, est: EstimationDerived): MetricsResult | null {
  if (!p.metrics) return null;
  return computeMetrics(p.metrics, est.fp?.fp);
}

export function deriveBaselines(baselines: readonly Baseline[]): BaselineAverages {
  return baselineAverages(baselines);
}

export interface ProjectDerived {
  est: EstimationDerived;
  sched: ScheduleDerived;
  risks: ExposureResult<Risk>;
  metrics: MetricsResult | null;
  /** Null until an estimate is agreed (base cost needs agreed effort). */
  quote: QuoteResult | null;
  /** CPM plan vs COCOMO-II TDEV; null without both a valid schedule and a post-architecture estimate. */
  scheduleCheck: ScheduleCheck | null;
}

/** Everything the Overview and Report need, computed once. */
export function deriveProject(p: Project): ProjectDerived {
  const est = deriveEstimation(p);
  const sched = deriveSchedule(p);
  const risks = deriveRisks(p);
  const metrics = deriveMetrics(p, est);
  const quote = Number.isFinite(est.baseCost) ? computeQuote(est.baseCost, risks.managedExposure) : null;
  const scheduleCheck =
    sched.cpm.ok && sched.cpm.duration > 0 && est.cocomo?.kind === "post"
      ? checkSchedule(sched.cpm.duration, p.durationUnit, est.cocomo.result.tdev, est.cocomo.result.pm)
      : null;
  return { est, sched, risks, metrics, quote, scheduleCheck };
}
