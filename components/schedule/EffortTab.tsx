"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceArea,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PieChart as PieIcon } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { SectionCard } from "@/components/common/SectionCard";
import { ResultCard } from "@/components/common/ResultCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Callout } from "@/components/common/Callout";
import { ChartTooltip, axisProps } from "@/components/common/ChartTooltip";
import { fmt } from "@/components/common/fmt";
import { tm, tn } from "@/components/common/Tex";
import { BUCKET_LABELS, computeEffortSplit, type Bucket } from "@/lib/calc/effortSplit";
import { compressSchedule, MAX_COMPRESSION } from "@/lib/calc/softwareEquation";
import { deriveEstimation, deriveSchedule } from "@/lib/derive";
import { formatCurrency, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const BUCKET_COLOR: Record<Bucket, string> = {
  frontEnd: "var(--series-1)",
  coding: "var(--series-2)",
  testing: "var(--series-3)",
};

export function EffortTab() {
  const { project } = useProject();
  const split = useMemo(() => computeEffortSplit(project.schedule.tasks), [project.schedule.tasks]);

  return (
    <div className="flex flex-col gap-6">
      {split.total > 0 ? (
        <SplitSection split={split} />
      ) : (
        <EmptyState icon={PieIcon} accent="var(--accent-schedule)" title="No task budgets yet">
          Give tasks a phase and a budget on the Tasks tab to check the 40-20-40 effort split.
        </EmptyState>
      )}
      <CompressionSection />
    </div>
  );
}

function SplitSection({ split }: { split: ReturnType<typeof computeEffortSplit> }) {
  const buckets: Bucket[] = ["frontEnd", "coding", "testing"];
  const data = buckets.map((b) => ({ key: b, name: BUCKET_LABELS[b], value: split.byBucket[b].amount, ...split.byBucket[b] }));
  return (
    <SectionCard
      title="Effort distribution — the 40-20-40 check"
      description="Each phase's share of the task budget, compared with Pressman's guideline."
    >
      <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <figure>
          <div className="relative h-56" aria-hidden>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart accessibilityLayer={false}>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={1.5} stroke="var(--surface)" strokeWidth={2} animationDuration={600}>
                  {data.map((d) => (
                    <Cell key={d.key} fill={BUCKET_COLOR[d.key]} />
                  ))}
                </Pie>
                <RTooltip
                  content={({ active, payload }) =>
                    active && payload?.[0] ? (
                      <ChartTooltip
                        title={payload[0].payload.name}
                        rows={[
                          { label: "Share", value: `${formatNumber(payload[0].payload.pct, 1)}%` },
                          { label: "Guideline", value: `${payload[0].payload.target}%` },
                        ]}
                      />
                    ) : null
                  }
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <div>
                <div className="text-small text-muted">Planned</div>
                <div className="font-mono text-[15px] font-semibold tabular-nums">
                  {buckets.map((b) => Math.round(split.byBucket[b].pct)).join("-")}
                </div>
                <div className="text-small font-normal text-muted">vs 40-20-40</div>
              </div>
            </div>
          </div>
          <figcaption className="sr-only">
            {data.map((d) => `${d.name}: ${formatNumber(d.pct, 1)}% (guideline ${d.target}%)`).join("; ")}
          </figcaption>
        </figure>

        <div className="flex flex-col gap-5">
          <ul className="flex flex-col gap-3">
            {data.map((d) => {
              const off = Math.abs(d.delta) > 10;
              return (
                <li key={d.key}>
                  <div className="mb-1 flex items-center gap-2 text-[13px]">
                    <span className="size-2.5 rounded-sm" style={{ background: BUCKET_COLOR[d.key] }} />
                    <span className="flex-1">{d.name}</span>
                    <span className="font-mono tabular-nums">{formatNumber(d.pct, 1)}%</span>
                    <span className={cn("w-24 text-right font-mono text-small tabular-nums", off ? "text-warning" : "text-muted")}>
                      target {d.target}%
                    </span>
                  </div>
                  <div className="relative h-2 rounded-full bg-surface-2">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, d.pct)}%`, background: BUCKET_COLOR[d.key] }} />
                    <span className="absolute -top-1 h-4 w-0.5 rounded bg-text/70" style={{ left: `${d.target}%` }} aria-hidden />
                  </div>
                </li>
              );
            })}
          </ul>

          <table className="w-full text-[13px]">
            <caption className="mb-2 text-left text-small text-muted">Detailed guideline</caption>
            <tbody>
              {split.detail.map((d) => (
                <tr key={d.key} className="border-b border-border/60">
                  <td className="py-1.5">{d.label}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums">{formatNumber(d.pct, 1)}%</td>
                  <td className="py-1.5 pl-4 text-right font-mono text-small tabular-nums text-muted">
                    {d.min}–{d.max}%
                  </td>
                  <td className={cn("w-24 py-1.5 pl-3 text-right text-small", d.within ? "text-success" : "text-warning")}>
                    {d.within ? "within" : d.pct < d.min ? "below" : "above"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {split.notes.map((n) => (
            <Callout key={n} tone="warning">
              {n}
            </Callout>
          ))}
        </div>
      </div>
    </SectionCard>
  );
}

function CompressionSection() {
  const { project } = useProject();
  const c = project.currency;
  const est = useMemo(() => deriveEstimation(project), [project]);
  const sched = useMemo(() => deriveSchedule(project), [project]);
  const [ratio, setRatio] = useState(1);

  const nominalE = Number.isFinite(est.agreedPM)
    ? { value: est.agreedPM, source: "agreed estimate" }
    : est.cocomo?.kind === "post"
      ? { value: est.cocomo.result.pm, source: "COCOMO-II" }
      : null;
  const nominalT =
    est.cocomo?.kind === "post"
      ? { value: est.cocomo.result.tdev, source: "COCOMO-II TDEV" }
      : sched.cpm.ok && sched.cpm.duration > 0
        ? { value: project.durationUnit === "weeks" ? sched.cpm.duration / 4.345 : sched.cpm.duration / 30.44, source: "critical path" }
        : null;

  if (!nominalE || !nominalT) {
    return (
      <SectionCard title="Schedule compression what-if" description="How effort explodes when the schedule is squeezed.">
        <Callout tone="info">
          Needs a nominal effort (agree an estimate, or fill in COCOMO-II) and a nominal schedule (COCOMO-II or tasks).
        </Callout>
      </SectionCard>
    );
  }

  const r = compressSchedule(nominalE.value, ratio);
  const tNew = nominalT.value * ratio;
  const cost = r.effortNew * project.laborRatePerPM;
  const curve = Array.from({ length: 41 }, (_, i) => {
    const q = 0.6 + i * 0.02;
    return { pct: Math.round((1 - q) * 100), effort: +compressSchedule(nominalE.value, q).effortNew.toFixed(2) };
  });

  return (
    <SectionCard
      title="Schedule compression what-if"
      description={
        <>
          Software-equation relationship <span className="font-mono">E ∝ 1/t⁴</span>: nominal effort from the {nominalE.source},
          nominal time from the {nominalT.source}.
        </>
      }
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          <div>
            <label htmlFor="compress" className="flex items-center justify-between text-[13px]">
              <span>Delivery time vs nominal</span>
              <span className={cn("font-mono tabular-nums", r.impossible && "text-danger")}>
                {r.compressionPct > 0 ? `compressed ${formatNumber(r.compressionPct, 0)}%` : r.compressionPct < 0 ? `stretched ${formatNumber(-r.compressionPct, 0)}%` : "nominal"}
              </span>
            </label>
            <input
              id="compress"
              type="range"
              min={-40}
              max={40}
              step={1}
              value={Math.round((1 - ratio) * 100)}
              onChange={(e) => setRatio(1 - Number(e.target.value) / 100)}
              className="mt-2 w-full accent-[var(--accent-schedule)]"
              aria-valuetext={`${formatNumber(tNew, 1)} months`}
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-muted">
              <span>stretch 40%</span>
              <span>nominal</span>
              <span>compress 40%</span>
            </div>
          </div>
          <figure>
            <div className="h-56" aria-hidden>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart accessibilityLayer={false} data={curve} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--grid)" />
                  <XAxis dataKey="pct" type="number" domain={[-40, 40]} {...axisProps} tickFormatter={(v) => `${v}%`} />
                  <YAxis {...axisProps} axisLine={false} width={44} />
                  <ReferenceArea x1={MAX_COMPRESSION * 100} x2={40} fill="var(--danger)" fillOpacity={0.08} label={{ value: "impossible region", fill: "var(--danger)", fontSize: 11, position: "insideTop" }} />
                  <RTooltip
                    content={({ active, payload }) =>
                      active && payload?.[0] ? (
                        <ChartTooltip
                          title={`Compressed ${payload[0].payload.pct}%`}
                          rows={[{ label: "Effort", value: `${formatNumber(payload[0].payload.effort, 1)} PM` }]}
                        />
                      ) : null
                    }
                  />
                  <Line type="monotone" dataKey="effort" stroke="var(--accent-schedule)" strokeWidth={2} dot={false} animationDuration={600} />
                  <ReferenceDot x={Math.round(r.compressionPct)} y={+r.effortNew.toFixed(2)} r={5} fill="var(--accent-schedule)" stroke="var(--surface)" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <figcaption className="text-small font-normal text-muted">
              Effort (PM) against schedule compression. Compressing 20% multiplies effort by {formatNumber(1 / 0.8 ** 4, 2)}×.
            </figcaption>
          </figure>
        </div>
        <div className="flex flex-col gap-3">
          {r.impossible && (
            <Callout tone="danger" title="Impossible region">
              Compressing more than {MAX_COMPRESSION * 100}% below nominal is not achievable, whatever the staffing.
            </Callout>
          )}
          <div className="grid grid-cols-2 gap-3">
            <ResultCard label="Delivery time" value={tNew} format={fmt.n(1)} unit="months" hint={`nominal ${formatNumber(nominalT.value, 1)}`} />
            <ResultCard label="Effort multiplier" value={r.multiplier} format={(v) => `${formatNumber(v, 2)}×`} tone={r.impossible ? "danger" : "default"} />
          </div>
          <ResultCard
            label="Effort"
            value={r.effortNew}
            format={fmt.n(1)}
            unit="person-months"
            emphasis
            tone={r.impossible ? "danger" : "default"}
            working={[
              { tex: `E_{new} = E_{nominal} \\times \\left(\\dfrac{t_{nominal}}{t_{new}}\\right)^4` },
              { tex: `= ${tn(nominalE.value, 2)} \\times \\left(\\dfrac{1}{${tn(ratio, 2)}}\\right)^4 = ${tn(r.effortNew, 2)}\\ \\text{PM}` },
            ]}
          />
          <ResultCard
            label="Cost"
            value={cost}
            format={fmt.money(c)}
            hint={`nominal ${formatCurrency(nominalE.value * project.laborRatePerPM, c)}`}
            working={[{ tex: `${tn(r.effortNew, 2)} \\times ${tm(project.laborRatePerPM, c)} = ${tm(cost, c)}` }]}
          />
        </div>
      </div>
    </SectionCard>
  );
}
