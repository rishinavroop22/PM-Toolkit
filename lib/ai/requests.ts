// Builds AI request bodies from the project and its derived results (SPEC §6).
// Every number the assistant sees is computed here by the formulas and passed pre-formatted —
// the model only explains or drafts text around them (golden rule: AI never computes displayed numbers).

import type { ProjectDerived } from "@/lib/derive";
import { formatCurrency, formatDate, formatNumber, formatPercent } from "@/lib/format";
import type { Project, Risk } from "@/lib/types";
import type { ExplainStatusRequest, ReportSummaryRequest, RisksSuggestRequest, RMMMDraftRequest } from "./schemas";

const num = (n: number, d = 2) => (Number.isFinite(n) ? formatNumber(n, d) : "n/a");

export function risksRequest(p: Project, d: ProjectDerived, description: string): RisksSuggestRequest {
  const cpm = d.sched.cpm;
  const unit = p.durationUnit;
  const cpmDuration = cpm.ok && cpm.duration > 0
    ? `${num(cpm.duration, 1)} ${unit}${d.scheduleCheck ? ` (${num(d.scheduleCheck.cpmMonths, 1)} months)` : ""}`
    : null;
  const cocomo = d.est.cocomo?.kind === "post" ? d.est.cocomo.result : null;
  const people = p.metrics?.people ?? (cocomo && Number.isFinite(cocomo.staff) ? Math.round(cocomo.staff * 10) / 10 : null);
  return {
    description,
    type: p.type,
    currency: p.currency,
    laborRatePerPM: p.laborRatePerPM,
    agreedEffortPM: Number.isFinite(d.est.agreedPM) ? Math.round(d.est.agreedPM * 100) / 100 : null,
    cpmDuration,
    cocomoTdevMonths: cocomo && Number.isFinite(cocomo.tdev) ? Math.round(cocomo.tdev * 10) / 10 : null,
    teamSize: people ?? null,
    existingRiskTitles: p.risks.map((r) => r.title).filter(Boolean),
  };
}

export function rmmmRequest(p: Project, r: Risk): RMMMDraftRequest {
  return {
    risk: {
      title: r.title || "Untitled risk",
      category: r.category,
      probability: r.probability,
      impactLevel: r.impactLevel,
      costImpact: r.costImpact,
      exposure: r.probability * r.costImpact,
    },
    project: { name: p.name, description: p.description.slice(0, 6000), type: p.type, currency: p.currency },
  };
}

/** Status explainer input: EVA indices, critical path progress, slack and live risks (SPEC §6.3). */
export function statusRequest(p: Project, d: ProjectDerived): ExplainStatusRequest | null {
  const e = d.sched.eva;
  if (!e) return null;
  const c = p.currency;
  const eva: Record<string, string> = {
    BAC: formatCurrency(e.BAC, c),
    BCWS: formatCurrency(e.BCWS, c),
    BCWP: formatCurrency(e.BCWP, c),
    ACWP: formatCurrency(e.ACWP, c),
    SV: formatCurrency(e.SV, c),
    SPI: num(e.SPI, 2),
    CV: formatCurrency(e.CV, c),
    CPI: num(e.CPI, 2),
    "Percent scheduled": formatPercent(e.pctScheduled),
    "Percent complete": formatPercent(e.pctComplete),
    EAC: Number.isFinite(e.EAC) ? formatCurrency(e.EAC, c) : "n/a",
    ETC: Number.isFinite(e.ETC) ? formatCurrency(e.ETC, c) : "n/a",
    VAC: Number.isFinite(e.VAC) ? formatCurrency(e.VAC, c) : "n/a",
    "Schedule status": e.scheduleStatus,
    "Cost status": e.costStatus,
  };
  const cpm = d.sched.cpm;
  const tasks = p.schedule.tasks;
  const critical = cpm.ok ? tasks.filter((t) => cpm.tasks[t.id]?.critical) : [];
  const withSlack = cpm.ok ? tasks.filter((t) => (cpm.tasks[t.id]?.slack ?? 0) > 0) : [];
  const live = d.risks.sorted
    .filter((r) => r.status !== "closed")
    .slice(0, 8)
    .map((r) => ({ title: r.title || "Untitled risk", status: r.status, exposure: formatCurrency(r.probability * r.costImpact, c) }));
  return {
    projectName: p.name,
    currency: c,
    statusDate: p.schedule.statusDate ? formatDate(p.schedule.statusDate) : null,
    eva,
    criticalPathTasks: critical.slice(0, 100).map((t) => ({ id: t.id, name: t.name, percentComplete: t.percentComplete })),
    tasksWithSlack: withSlack
      .slice(0, 100)
      .map((t) => ({ id: t.id, name: t.name, slack: `${num(cpm.ok ? cpm.tasks[t.id].slack : 0, 1)} ${p.durationUnit}` })),
    notableRisks: live,
  };
}

/** Compact, pre-formatted snapshot of every computed result for the report summary (SPEC §6.4). */
export function reportRequest(p: Project, d: ProjectDerived): ReportSummaryRequest {
  const c = p.currency;
  const money = (n: number) => (Number.isFinite(n) ? formatCurrency(n, c) : "n/a");
  const { est, sched, risks, metrics, quote, scheduleCheck } = d;
  const snapshot: Record<string, unknown> = {
    name: p.name,
    client: p.client ?? null,
    type: p.type,
    description: p.description.slice(0, 2000),
    laborRatePerPM: money(p.laborRatePerPM),
    estimation: {
      methods: est.methods.map((m) => ({ method: m.label, effortPM: num(m.effortPM), excluded: m.excluded ?? null })),
      spreadPercent: num(est.reconcile.spreadPct, 1),
      spreadWarning: est.reconcile.warning,
      agreedEffortPM: num(est.agreedPM),
      functionPoints: est.fp ? num(est.fp.fp, 2) : null,
      totalLOC: est.loc ? num(est.loc.totalLOC, 0) : null,
      cocomoTdevMonths: est.cocomo?.kind === "post" ? num(est.cocomo.result.tdev, 1) : null,
    },
    schedule: sched.cpm.ok
      ? {
          durationText: `${num(sched.cpm.duration, 1)} ${p.durationUnit}`,
          tasks: p.schedule.tasks.length,
          criticalPaths: sched.cpm.criticalPaths.map((path) => path.map((id) => p.schedule.tasks.find((t) => t.id === id)?.name ?? id).join(" → ")),
          vsCocomo: scheduleCheck
            ? { ratio: num(scheduleCheck.ratio, 2), compressed: scheduleCheck.shorter, effortIfHeldPM: scheduleCheck.compression.impossible ? "impossible (over 25% compression)" : num(scheduleCheck.compression.effortNew) }
            : null,
        }
      : { issue: "Schedule has validation issues" },
    eva: sched.eva
      ? { SPI: num(sched.eva.SPI), CPI: num(sched.eva.CPI), SV: money(sched.eva.SV), CV: money(sched.eva.CV), EAC: money(sched.eva.EAC), VAC: money(sched.eva.VAC) }
      : null,
    risks: {
      counted: risks.sorted.length,
      managed: risks.managed.map((r) => ({ title: r.title, exposure: money(r.probability * r.costImpact), status: r.status })),
      contingency: money(risks.managedExposure),
      totalExposure: money(risks.totalExposure),
    },
    quote: quote ? { baseCost: money(quote.baseCost), contingency: money(quote.contingency), quote: money(quote.quote) } : null,
    metrics: metrics
      ? { DRE: formatPercent(metrics.dre), defectsPerKLOC: num(metrics.size.defectsPerKLOC), costPerLOC: num(metrics.size.costPerLOC) }
      : null,
  };
  return { project: snapshot };
}

/** Plain-text email body from a structured AI note. */
export function asEmail(subject: string, headline: string | undefined, body: string, points: { title: string; items: string[] }[] = []) {
  const lines = [`Subject: ${subject}`, "", headline ? `${headline}\n` : "", body, ""];
  for (const sec of points) {
    if (!sec.items.length) continue;
    lines.push(`${sec.title}:`, ...sec.items.map((i) => `- ${i}`), "");
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
