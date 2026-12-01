"use client";

import { useMemo } from "react";
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { CircleCheck, CircleAlert, Eye, Gauge, Route, Users } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { SectionCard } from "@/components/common/SectionCard";
import { ResultCard } from "@/components/common/ResultCard";
import { NumberInput } from "@/components/common/NumberInput";
import { Segmented } from "@/components/common/Segmented";
import { Callout } from "@/components/common/Callout";
import { StatusExplainer } from "@/components/common/StatusExplainer";
import { ChartTooltip, axisProps } from "@/components/common/ChartTooltip";
import { fmt } from "@/components/common/fmt";
import { tm, tn } from "@/components/common/Tex";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { offsetToDate } from "@/lib/calc/cpm";
import { sCurves, taskProgress, type EVAStatus } from "@/lib/calc/eva";
import { deriveSchedule } from "@/lib/derive";
import { formatCurrencyCompact, formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS: Record<EVAStatus, { label: string; tone: "success" | "warning" | "danger"; Icon: typeof CircleCheck }> = {
  onTrack: { label: "On track", tone: "success", Icon: CircleCheck },
  watch: { label: "Watch", tone: "warning", Icon: Eye },
  atRisk: { label: "At risk", tone: "danger", Icon: CircleAlert },
};

export function StatusChip({ status, what }: { status: EVAStatus; what: string }) {
  const s = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-small",
        s.tone === "success" && "border-success/30 bg-success/10 text-success",
        s.tone === "warning" && "border-warning/30 bg-warning/10 text-warning",
        s.tone === "danger" && "border-danger/30 bg-danger/10 text-danger",
      )}
    >
      <s.Icon className="size-3.5" /> {what}: {s.label}
    </span>
  );
}

const toneOf = (s: EVAStatus) => (s === "onTrack" ? "success" : s === "watch" ? "warning" : "danger");

export function EVATab() {
  const { project, mutate } = useProject();
  const s = project.schedule;
  const c = project.currency;
  const d = useMemo(() => deriveSchedule(project), [project]);
  const eva = d.eva;
  const unit = project.durationUnit;

  const progress = useMemo(
    () => (d.cpm.ok && s.statusDate ? taskProgress(s.tasks, d.cpm.tasks, d.statusT, s.evaRule) : []),
    [d, s.tasks, s.statusDate, s.evaRule],
  );
  const behindCritical = progress.filter((p) => p.behind && p.critical);
  const slackSources = progress.filter((p) => !p.critical && p.slack > 0 && p.actual < 100);
  const nameOf = (id: string) => s.tasks.find((t) => t.id === id)?.name || id;

  const curves = useMemo(
    () => (s.evaMode === "fromTasks" && d.cpm.ok && s.tasks.length ? sCurves(s.tasks, d.cpm.tasks, d.cpm.duration, d.statusT, s.evaRule) : []),
    [s, d],
  );

  const setManual = (k: "BAC" | "BCWS" | "BCWP" | "ACWP", n: number) =>
    mutate((dr) => {
      dr.schedule.evaManual = { ...(dr.schedule.evaManual ?? { BAC: 0, BCWS: 0, BCWP: 0, ACWP: 0 }), [k]: n };
    });

  const W = eva
    ? {
        sv: [{ tex: `SV = BCWP - BCWS = ${tm(eva.BCWP, c)} - ${tm(eva.BCWS, c)} = ${tm(eva.SV, c)}` }],
        spi: [{ tex: `SPI = \\dfrac{BCWP}{BCWS} = \\dfrac{${tm(eva.BCWP, c)}}{${tm(eva.BCWS, c)}} = ${tn(eva.SPI, 4)}` }],
        cv: [{ tex: `CV = BCWP - ACWP = ${tm(eva.BCWP, c)} - ${tm(eva.ACWP, c)} = ${tm(eva.CV, c)}` }],
        cpi: [{ tex: `CPI = \\dfrac{BCWP}{ACWP} = \\dfrac{${tm(eva.BCWP, c)}}{${tm(eva.ACWP, c)}} = ${tn(eva.CPI, 4)}` }],
        sched: [{ tex: `\\%\\ \\text{scheduled} = \\dfrac{BCWS}{BAC} = \\dfrac{${tm(eva.BCWS, c)}}{${tm(eva.BAC, c)}} = ${tn(eva.pctScheduled * 100, 2)}\\%` }],
        done: [{ tex: `\\%\\ \\text{complete} = \\dfrac{BCWP}{BAC} = \\dfrac{${tm(eva.BCWP, c)}}{${tm(eva.BAC, c)}} = ${tn(eva.pctComplete * 100, 2)}\\%` }],
        eac: [{ tex: `EAC = \\dfrac{BAC}{CPI} = \\dfrac{${tm(eva.BAC, c)}}{${tn(eva.CPI, 4)}} = ${tm(eva.EAC, c)}` }],
        etc: [{ tex: `ETC = EAC - ACWP = ${tm(eva.EAC, c)} - ${tm(eva.ACWP, c)} = ${tm(eva.ETC, c)}` }],
        vac: [{ tex: `VAC = BAC - EAC = ${tm(eva.BAC, c)} - ${tm(eva.EAC, c)} = ${tm(eva.VAC, c)}` }],
      }
    : null;
  const money = fmt.money(c);

  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        title="Earned value inputs"
        description="Enter the four values yourself, or compute them from the tasks at the status date."
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="EVA mode"
              value={s.evaMode}
              onChange={(m) =>
                mutate((dr) => {
                  dr.schedule.evaMode = m;
                })
              }
              options={[
                { value: "manual", label: "Manual" },
                { value: "fromTasks", label: "From tasks" },
              ]}
            />
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="status-date">Status date</Label>
              <Input
                id="status-date"
                type="date"
                className="w-44 font-mono"
                value={s.statusDate ?? ""}
                onChange={(e) =>
                  mutate((dr) => {
                    dr.schedule.statusDate = e.target.value || undefined;
                  })
                }
              />
            </div>
            {s.statusDate && (
              <p className="pb-2 text-small font-normal text-muted">
                = {unit} <span className="font-mono text-text">{formatNumber(d.statusT, 1)}</span> from the start
              </p>
            )}
            {s.evaMode === "fromTasks" && (
              <Segmented
                label="Earning rule"
                value={s.evaRule}
                onChange={(r) =>
                  mutate((dr) => {
                    dr.schedule.evaRule = r;
                  })
                }
                options={[
                  { value: "linear", label: "Linear" },
                  { value: "zeroHundred", label: "0/100 rule" },
                ]}
              />
            )}
          </div>
          {s.evaMode === "manual" ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  ["BAC", "Budget at completion"],
                  ["BCWS", "Planned value (BCWS)"],
                  ["BCWP", "Earned value (BCWP)"],
                  ["ACWP", "Actual cost (ACWP)"],
                ] as const
              ).map(([k, l]) => (
                <div key={k} className="flex flex-col gap-1.5">
                  <Label htmlFor={`eva-${k}`}>{l}</Label>
                  <NumberInput id={`eva-${k}`} value={s.evaManual?.[k]} step={10000} onChange={(n) => setManual(k, n)} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-small font-normal text-muted">
              BCWS = Σ budget × planned fraction done by the status date ({s.evaRule === "linear" ? "linear over each task's ES→EF" : "full budget only once a task's EF has passed"}).
              BCWP = Σ budget × % complete{s.evaRule === "zeroHundred" ? " (only 100% earns)" : ""}. ACWP = Σ actual cost. BAC = Σ budget.
            </p>
          )}
          {s.evaMode === "fromTasks" && !d.cpm.ok && <Callout tone="danger">Fix the task dependencies first — the schedule has a cycle.</Callout>}
          {s.evaMode === "fromTasks" && !s.statusDate && <Callout tone="info">Pick a status date to compute planned value.</Callout>}
        </div>
      </SectionCard>

      {eva && W ? (
        <>
          <div className="flex flex-wrap gap-2">
            <StatusChip status={eva.scheduleStatus} what="Schedule" />
            <StatusChip status={eva.costStatus} what="Cost" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ResultCard label="Schedule performance (SPI)" value={eva.SPI} format={fmt.ratio(4)} emphasis tone={toneOf(eva.scheduleStatus)} working={W.spi} />
            <ResultCard label="Cost performance (CPI)" value={eva.CPI} format={fmt.ratio(4)} emphasis tone={toneOf(eva.costStatus)} working={W.cpi} />
            <ResultCard label="Schedule variance (SV)" value={eva.SV} format={money} tone={eva.SV < 0 ? "danger" : "default"} working={W.sv} />
            <ResultCard label="Cost variance (CV)" value={eva.CV} format={money} tone={eva.CV < 0 ? "danger" : "default"} working={W.cv} />
            <ResultCard label="% scheduled for completion" value={eva.pctScheduled * 100} format={fmt.pct(2)} working={W.sched} />
            <ResultCard label="% complete" value={eva.pctComplete * 100} format={fmt.pct(2)} working={W.done} />
            <ResultCard label="Estimate at completion (EAC)" value={eva.EAC} format={money} working={W.eac} hint={`BAC ${formatCurrencyCompact(eva.BAC, c)}`} />
            <ResultCard label="Estimate to complete (ETC)" value={eva.ETC} format={money} working={W.etc} />
            <ResultCard label="Variance at completion (VAC)" value={eva.VAC} format={money} tone={eva.VAC < 0 ? "danger" : "default"} working={W.vac} />
          </div>
        </>
      ) : (
        <Callout tone="info" title="No EVA results yet">
          {s.evaMode === "manual" ? "Enter BAC and the three values above." : "Add tasks with budgets and pick a status date."}
        </Callout>
      )}

      {(behindCritical.length > 0 || slackSources.length > 0) && (
        <SectionCard title="What this means for the schedule" description={`Task progress at ${formatDate(s.statusDate)} compared with the plan.`}>
          <ul className="flex flex-col gap-2">
            {behindCritical.map((p) => (
              <li key={p.id}>
                <Callout tone="danger">
                  <Route className="mr-1 inline size-3.5 align-[-2px]" />
                  Task {p.id} ({nameOf(p.id)}) is on the critical path — this delay moves the end date. Planned{" "}
                  {formatNumber(p.planned, 0)}% done, actually {formatNumber(p.actual, 0)}%.
                </Callout>
              </li>
            ))}
            {slackSources.map((p) => (
              <li key={p.id}>
                <Callout tone="info">
                  <Users className="mr-1 inline size-3.5 align-[-2px]" />
                  Task {p.id} ({nameOf(p.id)}) has {p.slack} {unit} of slack — a source of people to reassign
                  {behindCritical.length ? ` to ${behindCritical.map((b) => b.id).join(", ")}` : ""}.
                </Callout>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {curves.length > 0 && eva && (
        <SectionCard
          title="S-curves"
          description="Planned value is exact. Earned value and actual cost are only known at the status date; the earlier part of those lines is drawn in proportion to plan."
        >
          <figure>
            <div className="h-72" aria-hidden>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart accessibilityLayer={false} data={curves} margin={{ top: 16, right: 24, bottom: 4, left: 8 }}>
                  <CartesianGrid vertical={false} stroke="var(--grid)" />
                  <XAxis dataKey="t" type="number" domain={[0, "dataMax"]} {...axisProps} tickFormatter={(v) => `${v}`} />
                  <YAxis {...axisProps} axisLine={false} width={64} tickFormatter={(v) => formatCurrencyCompact(v, c)} />
                  <ReferenceLine x={d.statusT} stroke="var(--primary)" strokeDasharray="3 3" label={{ value: "status", fill: "var(--muted)", fontSize: 11, position: "top" }} />
                  <RTooltip
                    content={({ active, payload, label }) =>
                      active && payload?.length ? (
                        <ChartTooltip
                          title={`${unit === "weeks" ? "Week" : "Day"} ${formatNumber(Number(label), 1)} · ${formatDate(offsetToDate(project.startDate, Number(label), unit))}`}
                          rows={payload.map((p) => ({
                            label: String(p.name),
                            value: formatCurrencyCompact(Number(p.value), c),
                            color: String(p.color),
                            dash: p.dataKey === "EV",
                          }))}
                        />
                      ) : null
                    }
                  />
                  <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, color: "var(--muted)" }} />
                  <Line name="Planned value (BCWS)" dataKey="PV" stroke="var(--series-1)" strokeWidth={2} dot={false} animationDuration={600} />
                  <Line name="Earned value (BCWP)" dataKey="EV" stroke="var(--series-3)" strokeWidth={2} strokeDasharray="6 3" dot={false} connectNulls={false} animationDuration={600} />
                  <Line name="Actual cost (ACWP)" dataKey="AC" stroke="var(--series-2)" strokeWidth={2} dot={false} connectNulls={false} animationDuration={600} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <figcaption className="mt-2 text-small font-normal text-muted">
              At the status date: planned {formatCurrencyCompact(eva.BCWS, c)}, earned {formatCurrencyCompact(eva.BCWP, c)}, actual{" "}
              {formatCurrencyCompact(eva.ACWP, c)}. Budget at completion {formatCurrencyCompact(eva.BAC, c)}.
            </figcaption>
          </figure>
        </SectionCard>
      )}

      {eva && <StatusExplainer />}

      {eva && (
        <p className="flex items-center gap-1.5 text-small font-normal text-muted">
          <Gauge className="size-3.5" /> SPI/CPI ≥ 1 on track · 0.9–1 watch · below 0.9 at risk.
        </p>
      )}
    </div>
  );
}
