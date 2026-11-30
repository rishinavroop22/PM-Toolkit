"use client";

import { motion, useReducedMotion } from "motion/react";
import { Tooltip } from "@/components/ui/tooltip";
import { offsetToDate, type CPMTask } from "@/lib/calc/cpm";
import { formatDate } from "@/lib/format";
import type { DurationUnit, ID, Task } from "@/lib/types";
import { cn } from "@/lib/utils";

function niceStep(duration: number, target = 10): number {
  const raw = Math.max(1, duration / target);
  const pow = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 5, 10]) if (raw <= m * pow) return m * pow;
  return 10 * pow;
}

/**
 * Custom HTML Gantt (SPEC §5.2c). Bars grow from the left with a stagger; critical tasks are danger-red
 * with a slow glow; slack is a faded extension to LF; a vertical line marks the status date.
 */
export function Gantt({
  tasks,
  cpm,
  duration,
  startDate,
  unit,
  statusT,
  compact = false,
}: {
  tasks: Task[];
  cpm: Record<ID, CPMTask>;
  duration: number;
  startDate: string;
  unit: DurationUnit;
  statusT?: number;
  compact?: boolean;
}) {
  const reduce = useReducedMotion();
  const rows = [...tasks].filter((t) => cpm[t.id]).sort((a, b) => cpm[a.id].ES - cpm[b.id].ES || cpm[a.id].EF - cpm[b.id].EF);
  const span = Math.max(duration, 1);
  const pct = (x: number) => `${(x / span) * 100}%`;
  const step = niceStep(span, compact ? 6 : 12);
  const ticks: number[] = [];
  for (let t = 0; t <= span + 1e-9; t += step) ticks.push(t);
  const rowH = compact ? 26 : 36;
  const unitShort = unit === "weeks" ? "wk" : "d";
  const showStatus = statusT !== undefined && statusT >= 0 && statusT <= span;

  return (
    <div className="overflow-x-auto overflow-y-hidden">
      <div className={cn("grid", compact ? "min-w-[480px] grid-cols-[120px_1fr]" : "min-w-[760px] grid-cols-[220px_1fr]")}>
        {/* header */}
        <div className="border-b border-border pb-2 text-small text-muted">Task</div>
        <div className="relative h-6 border-b border-border">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 font-mono text-[11px] text-muted" style={{ left: pct(t) }}>
              {t}
              {t === 0 ? ` ${unitShort}` : ""}
            </span>
          ))}
        </div>

        {rows.map((t, i) => {
          const c = cpm[t.id];
          const tip = (
            <div className="flex flex-col gap-0.5">
              <span className="font-medium">
                {t.id} · {t.name || "Untitled"}
              </span>
              <span className="font-mono text-[11px] text-muted">
                ES {c.ES} · EF {c.EF} · LS {c.LS} · LF {c.LF} · slack {c.slack}
              </span>
              <span className="text-[11px] text-muted">
                {formatDate(offsetToDate(startDate, c.ES, unit))} → {formatDate(offsetToDate(startDate, c.EF, unit))}
              </span>
              <span className="text-[11px]">{c.critical ? "On the critical path" : `Can slip ${c.slack} ${unit} without delaying the end`}</span>
            </div>
          );
          return (
            <div key={t.id} className="contents">
              <div className="flex min-w-0 items-center gap-2 border-b border-border/50 pr-3" style={{ height: rowH }}>
                <span className={cn("font-mono text-[11px] font-semibold", c.critical ? "text-danger" : "text-muted")}>{t.id}</span>
                <span className={cn("truncate", compact ? "text-small font-normal" : "text-[13px]")}>{t.name || "Untitled"}</span>
              </div>
              <div className="relative border-b border-border/50" style={{ height: rowH }}>
                {/* gridlines */}
                {ticks.map((tk) => (
                  <span key={tk} aria-hidden className="absolute inset-y-0 w-px bg-[var(--grid)]" style={{ left: pct(tk) }} />
                ))}
                {/* slack: faded extension from EF to LF */}
                {c.slack > 0 && (
                  <motion.span
                    aria-hidden
                    className="absolute top-1/2 h-2 -translate-y-1/2 rounded-r-full border border-dashed border-schedule/40 bg-schedule/10"
                    style={{ left: pct(c.EF), width: pct(c.slack) }}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 + i * 0.04, duration: 0.3 }}
                  />
                )}
                <Tooltip content={tip}>
                  <motion.button
                    type="button"
                    aria-label={`${t.id} ${t.name}: ${c.ES} to ${c.EF} ${unit}${c.critical ? ", critical" : `, slack ${c.slack}`}`}
                    className={cn(
                      "absolute top-1/2 -translate-y-1/2 origin-left overflow-hidden rounded-[4px]",
                      compact ? "h-3.5" : "h-5",
                      c.critical ? "critical-glow bg-danger" : "bg-schedule",
                    )}
                    style={{ left: pct(c.ES), width: pct(Math.max(c.duration, span * 0.004)) }}
                    initial={reduce ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.45, ease: "easeOut", delay: i * 0.04 }}
                  >
                    {/* progress fill */}
                    <span
                      aria-hidden
                      className="absolute inset-y-0 left-0 bg-white/25"
                      style={{ width: `${Math.min(100, Math.max(0, t.percentComplete))}%` }}
                    />
                  </motion.button>
                </Tooltip>
              </div>
            </div>
          );
        })}

        {/* status-date line spans the timeline column */}
        {showStatus && (
          <>
            <div />
            <div className="relative h-0">
              <span
                className="pointer-events-none absolute w-px bg-primary"
                style={{ left: pct(statusT!), bottom: 0, height: rows.length * rowH }}
                aria-hidden
              />
              <span
                className="absolute mt-1 -translate-x-1/2 whitespace-nowrap rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-white"
                style={{ left: pct(statusT!) }}
              >
                Status · {formatDate(offsetToDate(startDate, statusT!, unit))}
              </span>
            </div>
          </>
        )}
      </div>
      {!compact && (
        <div className={cn("flex flex-wrap items-center gap-4 text-small font-normal text-muted", showStatus ? "mt-8" : "mt-3")}>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded-[3px] bg-danger" /> Critical
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded-[3px] bg-schedule" /> Has slack
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-5 rounded-r-full border border-dashed border-schedule/40 bg-schedule/10" /> Slack
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded-[3px] bg-schedule">
              <span className="block h-full w-1/2 rounded-l-[3px] bg-white/25" />
            </span>
            Lighter part = % complete
          </span>
        </div>
      )}
    </div>
  );
}
