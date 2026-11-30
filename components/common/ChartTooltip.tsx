"use client";

/** Tooltip body for Recharts charts, using text tokens (values never wear the series colour). */
export function ChartTooltip({
  title,
  rows,
}: {
  title?: React.ReactNode;
  rows: { label: string; value: string; color?: string; dash?: boolean }[];
}) {
  return (
    <div className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-small shadow-lg">
      {title && <div className="mb-1 font-medium text-text">{title}</div>}
      <ul className="flex flex-col gap-0.5">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2 font-normal">
            {r.color && (
              <span
                aria-hidden
                className="inline-block h-0.5 w-3 rounded-full"
                style={{ background: r.dash ? `repeating-linear-gradient(90deg, ${r.color} 0 3px, transparent 3px 5px)` : r.color }}
              />
            )}
            <span className="text-muted">{r.label}</span>
            <span className="ml-auto pl-3 font-mono tabular-nums text-text">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const axisProps = {
  stroke: "var(--axis)",
  tick: { fill: "var(--muted)", fontSize: 11 },
  tickLine: false,
} as const;
