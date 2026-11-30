"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CPMTask } from "@/lib/calc/cpm";
import type { ID, Task } from "@/lib/types";

const NODE_W = 168;
const NODE_H = 66;
const COL_GAP = 64;
const ROW_GAP = 22;
const PAD = 16;

/** Activity-on-node diagram, left-to-right, layered by ES (SPEC §5.2c). Critical edges in red. */
export function NetworkView({
  tasks,
  cpm,
  criticalEdges,
}: {
  tasks: Task[];
  cpm: Record<ID, CPMTask>;
  criticalEdges: [ID, ID][];
}) {
  const reduce = useReducedMotion();
  const valid = tasks.filter((t) => cpm[t.id]);
  const layers = [...new Set(valid.map((t) => cpm[t.id].ES))].sort((a, b) => a - b);
  const pos = new Map<ID, { x: number; y: number }>();
  let maxRows = 0;
  layers.forEach((es, col) => {
    const inLayer = valid.filter((t) => cpm[t.id].ES === es).sort((a, b) => cpm[a.id].slack - cpm[b.id].slack);
    maxRows = Math.max(maxRows, inLayer.length);
    inLayer.forEach((t, row) => pos.set(t.id, { x: PAD + col * (NODE_W + COL_GAP), y: PAD + row * (NODE_H + ROW_GAP) }));
  });
  const width = PAD * 2 + layers.length * NODE_W + Math.max(0, layers.length - 1) * COL_GAP;
  const height = PAD * 2 + maxRows * NODE_H + Math.max(0, maxRows - 1) * ROW_GAP;
  const crit = new Set(criticalEdges.map(([a, b]) => `${a}>${b}`));

  const edges = valid.flatMap((t) =>
    t.dependsOn
      .filter((p) => pos.has(p))
      .map((p) => {
        const a = pos.get(p)!;
        const b = pos.get(t.id)!;
        const x1 = a.x + NODE_W;
        const y1 = a.y + NODE_H / 2;
        const x2 = b.x - 6;
        const y2 = b.y + NODE_H / 2;
        const mx = (x1 + x2) / 2;
        return { key: `${p}>${t.id}`, d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, critical: crit.has(`${p}>${t.id}`) };
      }),
  );

  return (
    <figure className="overflow-x-auto">
      <svg width={width} height={height} role="img" aria-labelledby="net-title" className="block">
        <title id="net-title">Activity-on-node network diagram</title>
        <defs>
          <marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
          </marker>
          <marker id="arrow-crit" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L8,4 L0,8 z" fill="var(--danger)" />
          </marker>
        </defs>
        {edges
          .sort((a, b) => Number(a.critical) - Number(b.critical))
          .map((e, i) => (
            <motion.path
              key={e.key}
              d={e.d}
              fill="none"
              stroke={e.critical ? "var(--danger)" : "var(--axis)"}
              strokeWidth={e.critical ? 2 : 1.5}
              markerEnd={e.critical ? "url(#arrow-crit)" : "url(#arrow)"}
              initial={reduce ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.15 + i * 0.03 }}
            />
          ))}
        {valid.map((t, i) => {
          const p = pos.get(t.id)!;
          const c = cpm[t.id];
          return (
            <motion.g
              key={t.id}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
            >
              <rect
                x={p.x}
                y={p.y}
                width={NODE_W}
                height={NODE_H}
                rx={10}
                fill="var(--surface)"
                stroke={c.critical ? "var(--danger)" : "var(--border)"}
                strokeWidth={c.critical ? 1.5 : 1}
              />
              <text x={p.x + 12} y={p.y + 22} className="fill-[var(--text)] font-mono text-[12px] font-semibold">
                {t.id}
              </text>
              <text x={p.x + 34} y={p.y + 22} className="fill-[var(--text)] text-[12px]">
                {(t.name || "Untitled").length > 18 ? (t.name || "Untitled").slice(0, 17) + "…" : t.name || "Untitled"}
              </text>
              <text x={p.x + 12} y={p.y + 44} className="fill-[var(--muted)] font-mono text-[11px]">
                ES {c.ES} · EF {c.EF}
              </text>
              <text x={p.x + 12} y={p.y + 58} className="fill-[var(--muted)] font-mono text-[11px]">
                dur {c.duration} · slack {c.slack}
              </text>
            </motion.g>
          );
        })}
      </svg>
      <figcaption className="mt-3 flex flex-wrap gap-4 text-small font-normal text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-6 bg-danger" /> Critical path
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-6 bg-[var(--axis)]" /> Dependency
        </span>
        <span>Columns are grouped by early start (ES).</span>
      </figcaption>
    </figure>
  );
}
