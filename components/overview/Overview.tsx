"use client";

import Link from "next/link";
import { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, FileText, Sparkles } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { PageHeader } from "@/components/common/PageHeader";
import { ResultCard } from "@/components/common/ResultCard";
import { SectionCard } from "@/components/common/SectionCard";
import { AISuggestButton } from "@/components/common/AISuggestButton";
import { fmt } from "@/components/common/fmt";
import { tn } from "@/components/common/Tex";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MODULES } from "@/components/shell/nav";
import { Gantt } from "@/components/schedule/Gantt";
import { StatusChip } from "@/components/schedule/EVATab";
import { EffortChart } from "@/components/estimation/EffortChart";
import { riskExposure } from "@/lib/calc/risk";
import { offsetToDate } from "@/lib/calc/cpm";
import { deriveProject } from "@/lib/derive";
import { formatCurrency, formatDate } from "@/lib/format";
import type { EVAStatus } from "@/lib/calc/eva";
import { cn } from "@/lib/utils";
import { CoreLoop, useLoopSteps } from "./CoreLoop";
import { QuoteCard } from "./QuoteCard";

const METHOD_LABEL: Record<string, string> = {
  average: "Average of methods",
  fp: "Function points",
  loc: "LOC (three-point)",
  cocomo: "COCOMO-II",
  custom: "Custom value",
};

const tone = (s: EVAStatus | undefined) => (s === "onTrack" ? "success" : s === "watch" ? "warning" : s === "atRisk" ? "danger" : "default");

function OpenLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 rounded-md text-small text-muted transition-colors hover:text-text">
      {children} <ArrowRight className="size-3.5" />
    </Link>
  );
}

export function Overview() {
  const { project, mutate } = useProject();
  const reduce = useReducedMotion();
  const d = useMemo(() => deriveProject(project), [project]);
  const steps = useLoopSteps(project, d);
  const mod = MODULES[0];
  const c = project.currency;
  const base = `/p/${project.id}`;
  const { est, sched, risks, metrics, quote } = d;
  const cpm = sched.cpm;
  const eva = sched.eva;
  const openManaged = risks.managed.filter((r) => r.status !== "closed").length;
  const top = risks.sorted.slice(0, 5);
  const maxRE = Math.max(1, ...top.map(riskExposure));
  const agreed = project.estimation.agreed;

  const kpis = [
    <ResultCard
      key="effort"
      label="Agreed effort"
      value={est.agreedPM}
      format={fmt.n(2)}
      unit="PM"
      hint={agreed ? METHOD_LABEL[agreed.method] : Number.isFinite(est.reconcile.mean) ? `Not agreed · mean ${fmt.n(2)(est.reconcile.mean)}` : "No estimate yet"}
    />,
    <ResultCard
      key="quote"
      label="Quoted price"
      value={quote?.quote ?? NaN}
      format={fmt.money(c)}
      emphasis
      hint="Base cost + risk contingency"
    />,
    <ResultCard
      key="duration"
      label="Planned duration"
      value={cpm.ok ? cpm.duration : NaN}
      format={fmt.int}
      unit={project.durationUnit}
      hint={cpm.ok && cpm.duration > 0 ? `Ends ${formatDate(offsetToDate(project.startDate, cpm.duration, project.durationUnit))}` : "Add tasks to plan"}
    />,
    <ResultCard
      key="spi"
      label="SPI"
      value={eva?.SPI ?? NaN}
      format={fmt.ratio(2)}
      tone={tone(eva?.scheduleStatus)}
      hint={eva ? "Schedule performance" : "Not tracking yet"}
      working={eva ? [{ tex: `SPI = \\frac{BCWP}{BCWS} = \\frac{${tn(eva.BCWP, 0)}}{${tn(eva.BCWS, 0)}} = ${tn(eva.SPI, 4)}` }] : undefined}
    />,
    <ResultCard
      key="cpi"
      label="CPI"
      value={eva?.CPI ?? NaN}
      format={fmt.ratio(2)}
      tone={tone(eva?.costStatus)}
      hint={eva ? "Cost performance" : "Not tracking yet"}
      working={eva ? [{ tex: `CPI = \\frac{BCWP}{ACWP} = \\frac{${tn(eva.BCWP, 0)}}{${tn(eva.ACWP, 0)}} = ${tn(eva.CPI, 4)}` }] : undefined}
    />,
    <ResultCard
      key="risks"
      label="Open managed risks"
      value={openManaged}
      format={fmt.int}
      tone={openManaged > 0 ? "warning" : "default"}
      hint={`of ${risks.managed.length} above the cutoff`}
    />,
    <ResultCard
      key="dre"
      label="DRE"
      value={metrics?.dre ?? NaN}
      format={fmt.ratio(2)}
      tone={metrics ? (metrics.dre >= 0.9 ? "success" : metrics.dre >= 0.75 ? "warning" : "danger") : "default"}
      hint={metrics ? "Defect removal efficiency" : "After release"}
    />,
  ];

  return (
    <>
      <PageHeader
        icon={mod.icon}
        accent={mod.accent}
        title={project.name}
        description={project.description || mod.blurb}
        actions={
          <Link href={`${base}/report`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
            <FileText /> Report
          </Link>
        }
      />

      <div className="flex flex-col gap-6">
        <CoreLoop steps={steps} />

        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          {kpis.map((k, i) => (
            <motion.li
              key={i}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
              className="[&>div]:h-full"
            >
              {k}
            </motion.li>
          ))}
        </ul>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-6">
            <SectionCard
              title="Schedule"
              description={cpm.ok && cpm.criticalPaths[0] ? `Critical path ${cpm.criticalPaths[0].join(" → ")}` : "Critical tasks in red"}
              actions={<OpenLink href={`${base}/schedule#gantt`}>Open schedule</OpenLink>}
            >
              {cpm.ok && project.schedule.tasks.length > 0 ? (
                <Gantt
                  tasks={project.schedule.tasks}
                  cpm={cpm.tasks}
                  duration={cpm.duration}
                  startDate={project.startDate}
                  unit={project.durationUnit}
                  statusT={project.schedule.statusDate ? sched.statusT : undefined}
                  compact
                />
              ) : (
                <p className="py-6 text-center text-muted">{cpm.ok ? "No tasks yet." : "Fix the task list to see the plan."}</p>
              )}
            </SectionCard>

            <SectionCard
              title="Estimates"
              description={
                est.methods.length
                  ? `Spread ${fmt.pct(1)(est.reconcile.spreadPct)}${est.reconcile.warning ? " — estimates disagree, recheck inputs" : ""}`
                  : "No estimates yet"
              }
              actions={<OpenLink href={`${base}/estimation#compare`}>Compare &amp; agree</OpenLink>}
            >
              {est.methods.length ? (
                <EffortChart methods={est.methods} mean={est.reconcile.mean} className="h-48" />
              ) : (
                <p className="py-6 text-center text-muted">Fill in FP, LOC or COCOMO-II to compare.</p>
              )}
            </SectionCard>
          </div>

          <div className="flex min-w-0 flex-col gap-6">
            <QuoteCard project={project} d={d} onMutate={mutate} />

            <SectionCard
              title="Status"
              description={eva ? `${fmt.pct(1)(eva.pctComplete * 100)} complete · EAC ${formatCurrency(eva.EAC, c)}` : "Earned value appears once tracking starts"}
              actions={<OpenLink href={`${base}/schedule#eva`}>EVA</OpenLink>}
            >
              {eva && (
                <div className="mb-4 flex flex-wrap gap-2">
                  <StatusChip status={eva.scheduleStatus} what="Schedule" />
                  <StatusChip status={eva.costStatus} what="Cost" />
                </div>
              )}
              <div className="rounded-lg border border-ai/25 bg-ai/5 p-3">
                <div className="flex items-center gap-1.5 text-small font-medium text-ai">
                  <Sparkles className="size-3.5" /> Plain-language explanation
                </div>
                <p className="mt-1 text-[13px] text-muted">
                  {project.aiNotes?.statusExplanation?.text ??
                    "The assistant will explain what SPI and CPI mean for this project and what to do next. It never changes the numbers."}
                </p>
                <div className="mt-3">
                  <AISuggestButton label="Explain status" />
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Top risks" description="By exposure" actions={<OpenLink href={`${base}/risks#table`}>All risks</OpenLink>}>
              {top.length ? (
                <ol className="flex flex-col gap-3">
                  {top.map((r, i) => {
                    const re = riskExposure(r);
                    const managed = risks.managed.some((m) => m.id === r.id);
                    return (
                      <li key={r.id} className="flex flex-col gap-1">
                        <div className="flex items-baseline gap-2 text-[13px]">
                          <span className="font-mono text-muted">{i + 1}</span>
                          <span className={cn("min-w-0 flex-1 truncate", r.status === "closed" && "text-muted line-through")} title={r.title}>
                            {r.title || "Untitled risk"}
                          </span>
                          {managed && <Badge tone="warning">managed</Badge>}
                          <span className="font-mono tabular-nums">{formatCurrency(re, c)}</span>
                        </div>
                        <div className="ml-5 h-1 overflow-hidden rounded-full bg-surface-2">
                          <motion.div
                            className="h-full origin-left rounded-full bg-risks"
                            style={{ width: `${(re / maxRE) * 100}%` }}
                            initial={reduce ? false : { scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.5, delay: 0.1 + i * 0.05, ease: "easeOut" }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="py-4 text-center text-muted">No risks yet.</p>
              )}
            </SectionCard>
          </div>
        </div>
      </div>
    </>
  );
}
