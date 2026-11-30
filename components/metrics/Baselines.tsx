"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { History, Trash } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { SectionCard } from "@/components/common/SectionCard";
import { ResultCard } from "@/components/common/ResultCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Segmented } from "@/components/common/Segmented";
import { ChartTooltip, axisProps } from "@/components/common/ChartTooltip";
import { fmt } from "@/components/common/fmt";
import { tn } from "@/components/common/Tex";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { deriveBaselines } from "@/lib/derive";
import { formatCurrency, formatNumber } from "@/lib/format";
import { useProjects } from "@/lib/store/projects";
import type { Baseline } from "@/lib/types";

type TrendKey = "locPerPM" | "fpPerPM" | "errorsPerKLOC" | "dre";
const TREND: Record<TrendKey, { label: string; digits: number }> = {
  locPerPM: { label: "LOC / PM", digits: 0 },
  fpPerPM: { label: "FP / PM", digits: 2 },
  errorsPerKLOC: { label: "Errors / KLOC", digits: 2 },
  dre: { label: "DRE", digits: 2 },
};

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "2-digit",
  });

export function Baselines() {
  const { project } = useProject();
  const baselines = useProjects((s) => s.baselines);
  const removeBaseline = useProjects((s) => s.removeBaseline);
  const avg = useMemo(() => deriveBaselines(baselines), [baselines]);
  const [trend, setTrend] = useState<TrendKey>("locPerPM");
  const [pending, setPending] = useState<Baseline | null>(null);
  const sorted = useMemo(
    () => [...baselines].sort((a, b) => a.date.localeCompare(b.date)),
    [baselines],
  );

  if (baselines.length === 0)
    return (
      <EmptyState
        icon={History}
        accent="var(--accent-metrics)"
        title="No baselines yet"
      >
        Save a finished project&apos;s metrics from the Project metrics tab.
        Baselines are shared across projects and seed new estimates.
      </EmptyState>
    );

  const avgWorking = (key: "locPerPM" | "fpPerPM", digits: number) => {
    const vals = baselines
      .map((b) => b[key])
      .filter((v): v is number => v !== undefined && Number.isFinite(v));
    return [
      {
        tex: `\\overline{x} = \\frac{${vals.map((v) => tn(v, digits)).join(" + ") || "0"}}{${vals.length}} = ${tn(avg[key], digits)}`,
      },
    ];
  };
  const data = sorted.map((b) => ({
    name: b.projectName,
    date: shortDate(b.date),
    value: b[trend] ?? null,
  }));
  const t = TREND[trend];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ResultCard
          label="Avg productivity (LOC)"
          value={avg.locPerPM}
          format={fmt.n(0)}
          unit="LOC/PM"
          emphasis
          hint="Default LOC/PM for new projects"
          working={avgWorking("locPerPM", 2)}
        />
        <ResultCard
          label="Avg productivity (FP)"
          value={avg.fpPerPM}
          format={fmt.n(2)}
          unit="FP/PM"
          hint="Default FP/PM for new projects"
          working={avgWorking("fpPerPM", 2)}
        />
        <ResultCard
          label="Avg cost per FP"
          value={avg.costPerFP}
          format={fmt.money(project.currency)}
        />
        <ResultCard
          label="Avg DRE"
          value={avg.dre}
          format={fmt.ratio(2)}
          hint={`Across ${avg.count} baseline${avg.count === 1 ? "" : "s"}`}
        />
      </div>

      <SectionCard
        title="Trend"
        description="Oldest baseline on the left."
        actions={
          <Segmented
            label="Trend metric"
            value={trend}
            onChange={setTrend}
            options={(Object.keys(TREND) as TrendKey[]).map((k) => ({
              value: k,
              label: TREND[k].label,
            }))}
          />
        }
      >
        {sorted.length < 2 ? (
          <p className="py-10 text-center text-muted">
            Save at least two baselines to see a trend.
          </p>
        ) : (
          <figure>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data}
                  margin={{ top: 12, right: 16, bottom: 4, left: 4 }}
                >
                  <CartesianGrid stroke="var(--grid)" vertical={false} />
                  <XAxis dataKey="date" {...axisProps} />
                  <YAxis
                    {...axisProps}
                    width={56}
                    axisLine={false}
                    tickFormatter={(v: number) => formatNumber(v, t.digits)}
                  />
                  <RTooltip
                    cursor={{ stroke: "var(--axis)", strokeDasharray: "3 3" }}
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <ChartTooltip
                          title={(payload[0].payload as { name: string }).name}
                          rows={[
                            {
                              label: t.label,
                              value: formatNumber(
                                payload[0].value as number,
                                t.digits,
                              ),
                              color: "var(--series-3)",
                            },
                          ]}
                        />
                      ) : null
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="var(--series-3)"
                    strokeWidth={2}
                    dot={{
                      r: 4,
                      fill: "var(--series-3)",
                      stroke: "var(--surface)",
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 5,
                      stroke: "var(--surface)",
                      strokeWidth: 2,
                    }}
                    connectNulls
                    isAnimationActive
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <figcaption className="sr-only">
              {t.label} by baseline:{" "}
              {data
                .map(
                  (d) => `${d.name} ${formatNumber(d.value ?? NaN, t.digits)}`,
                )
                .join(", ")}
            </figcaption>
          </figure>
        )}
      </SectionCard>

      <SectionCard
        title="Saved baselines"
        description="Shared by every project in this browser."
        bodyClassName="px-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px]">
            <caption className="sr-only">Saved baselines</caption>
            <thead>
              <tr className="border-b border-border text-left text-small text-muted">
                <th className="py-2 pl-5 font-medium">Project</th>
                <th className="px-3 py-2 font-medium">Saved</th>
                <th className="px-3 py-2 text-right font-medium">LOC/PM</th>
                <th className="px-3 py-2 text-right font-medium">FP/PM</th>
                <th className="px-3 py-2 text-right font-medium">Cost/FP</th>
                <th className="px-3 py-2 text-right font-medium">
                  Errors/KLOC
                </th>
                <th className="px-3 py-2 text-right font-medium">
                  Defects/KLOC
                </th>
                <th className="px-3 py-2 text-right font-medium">DRE</th>
                <th className="w-12 pr-5" />
              </tr>
            </thead>
            <tbody>
              {sorted.map((b) => (
                <tr
                  key={b.id}
                  className="border-b border-border/60 last:border-0"
                >
                  <th scope="row" className="py-2 pl-5 text-left font-medium">
                    {b.projectName}
                  </th>
                  <td className="px-3 py-2 text-muted">
                    <time dateTime={b.date}>{shortDate(b.date)}</time>
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {formatNumber(b.locPerPM, 0)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {formatNumber(b.fpPerPM ?? NaN, 2)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {formatCurrency(b.costPerFP ?? NaN, project.currency)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {formatNumber(b.errorsPerKLOC, 2)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {formatNumber(b.defectsPerKLOC, 2)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {formatNumber(b.dre, 2)}
                  </td>
                  <td className="py-2 pr-5 text-right">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Delete baseline ${b.projectName}`}
                      onClick={() => setPending(b)}
                    >
                      <Trash />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <ConfirmDialog
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        title="Delete this baseline?"
        description={`${pending?.projectName ?? ""} will no longer count towards the averages used by new projects.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (pending) removeBaseline(pending.id);
          setPending(null);
        }}
      />
    </div>
  );
}
