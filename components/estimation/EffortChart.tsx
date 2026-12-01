"use client";

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip, axisProps } from "@/components/common/ChartTooltip";
import type { EstimationDerived } from "@/lib/derive";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Horizontal bars of effort per estimation method, with the mean as a dashed line. Excluded methods are muted. */
export function EffortChart({
  methods,
  mean,
  className = "h-64",
  animate = true,
}: {
  methods: EstimationDerived["methods"];
  mean: number;
  className?: string;
  animate?: boolean;
}) {
  const data = methods.map((m) => ({ ...m, value: Number.isFinite(m.effortPM) ? +m.effortPM.toFixed(2) : 0 }));
  return (
    <figure>
      <div className={cn(className)} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart accessibilityLayer={false} data={data} layout="vertical" margin={{ top: 20, right: 48, bottom: 4, left: 8 }} barCategoryGap={10}>
            <CartesianGrid horizontal={false} stroke="var(--grid)" />
            <XAxis type="number" {...axisProps} />
            <YAxis type="category" dataKey="label" width={150} {...axisProps} axisLine={false} />
            <RTooltip
              cursor={{ fill: "var(--surface-2)", opacity: 0.6 }}
              content={({ active, payload }) =>
                active && payload?.[0] ? (
                  <ChartTooltip title={payload[0].payload.label} rows={[{ label: "Effort", value: `${formatNumber(payload[0].payload.effortPM, 2)} PM` }]} />
                ) : null
              }
            />
            {Number.isFinite(mean) && (
              <ReferenceLine
                x={mean}
                stroke="var(--muted)"
                strokeDasharray="4 4"
                label={{ value: `mean ${formatNumber(mean, 2)}`, position: "top", fill: "var(--muted)", fontSize: 11 }}
              />
            )}
            <Bar
              dataKey="value"
              fill="var(--series-1)"
              radius={[0, 4, 4, 0]}
              maxBarSize={22}
              isAnimationActive={animate}
              animationDuration={600}
              label={{ position: "right", fill: "var(--muted)", fontSize: 11, formatter: (v: unknown) => formatNumber(Number(v), 1) }}
            >
              {data.map((m) => (
                <Cell key={m.method} fill={m.excluded ? "var(--axis)" : "var(--series-1)"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="sr-only">
        {methods.map((m) => `${m.label}: ${formatNumber(m.effortPM, 2)} person-months`).join("; ")}. Mean {formatNumber(mean, 2)}.
      </figcaption>
    </figure>
  );
}
