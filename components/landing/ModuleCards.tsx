"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
import { MODULES } from "@/components/shell/nav";

const FEATURES: Record<string, string[]> = {
  estimation: ["Function points, LOC, COCOMO-II", "Use case points, OO, software equation", "Compare, agree and decide make or buy"],
  schedule: ["Critical path with slack", "Gantt, network and effort split", "Earned value: SPI, CPI, EAC"],
  risks: ["Exposure = probability × cost", "Drag the managed-risk cutoff", "RMMM plan with status history"],
  metrics: ["Defect removal efficiency", "Size- and function-oriented metrics", "Baselines that sharpen the next estimate"],
};

/** Tiny looping previews revealed on hover / focus (SPEC §8 landing section 2). */
function Preview({ k, accent }: { k: string; accent: string }) {
  if (k === "estimation")
    return (
      <div className="flex h-full items-end gap-1.5">
        {[62, 74, 58, 80, 68].map((h, i) => (
          <span
            key={i}
            className="w-full origin-bottom rounded-t-[3px] transition-transform duration-500 ease-out group-hover:scale-y-100 group-focus-within:scale-y-100 scale-y-[0.35] [@media(hover:none)]:scale-y-100"
            style={{ height: `${h}%`, background: accent, opacity: 0.35 + i * 0.12, transitionDelay: `${i * 50}ms` }}
          />
        ))}
      </div>
    );
  if (k === "schedule")
    return (
      <div className="flex h-full flex-col justify-center gap-1.5">
        {[
          [0, 30],
          [30, 25],
          [30, 45],
          [55, 25],
          [80, 20],
        ].map(([l, w], i) => (
          <span
            key={i}
            className="h-2 origin-left rounded-[3px] transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-within:scale-x-100 scale-x-0 [@media(hover:none)]:scale-x-100"
            style={{ marginLeft: `${l}%`, width: `${w}%`, background: i === 1 || i === 4 ? "var(--danger)" : accent, transitionDelay: `${i * 70}ms` }}
          />
        ))}
      </div>
    );
  if (k === "risks")
    return (
      <div className="grid h-full grid-cols-4 gap-1">
        {Array.from({ length: 16 }, (_, i) => {
          const sev = (3 - Math.floor(i / 4)) + (i % 4);
          const bg = sev >= 5 ? "var(--danger)" : sev >= 3 ? accent : "var(--success)";
          return (
            <span
              key={i}
              className="rounded-[3px] opacity-25 transition-opacity duration-300 group-hover:opacity-80 group-focus-within:opacity-80 [@media(hover:none)]:opacity-80"
              style={{ background: bg, transitionDelay: `${(i % 4) * 40 + Math.floor(i / 4) * 40}ms` }}
            />
          );
        })}
      </div>
    );
  return (
    <svg viewBox="0 0 100 40" className="h-full w-full" preserveAspectRatio="none">
      <path
        d="M0 32 L20 26 L40 28 L60 16 L80 12 L100 6"
        fill="none"
        stroke={accent}
        strokeWidth="2"
        strokeLinecap="round"
        pathLength={1}
        className="transition-[stroke-dashoffset] duration-700 ease-out [stroke-dasharray:1] [stroke-dashoffset:1] group-hover:[stroke-dashoffset:0] group-focus-within:[stroke-dashoffset:0] [@media(hover:none)]:[stroke-dashoffset:0]"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function ModuleCards() {
  const mods = MODULES.filter((m) => m.key in FEATURES);
  return (
    <section aria-labelledby="modules-h" className="py-16">
      <h2 id="modules-h" className="text-h1">Four modules, one loop</h2>
      <p className="mt-2 max-w-2xl text-muted">Every number comes from a textbook formula you can open and check — “Show working” is on every result.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {mods.map((m, i) => {
          const Icon = m.icon;
          return (
            <motion.article
              key={m.key}
              tabIndex={0}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.35, delay: i * 0.06 }}
              className="group card flex flex-col p-5 outline-none transition-[transform,border-color] duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <span className="grid size-9 place-items-center rounded-lg" style={{ color: m.accent, background: `color-mix(in srgb, ${m.accent} 12%, transparent)` }}>
                <Icon className="size-[18px]" />
              </span>
              <h3 className="mt-4 text-h3">{m.label}</h3>
              <ul className="mt-2 flex flex-col gap-1.5 text-[13px] text-muted">
                {FEATURES[m.key].map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-3.5 shrink-0" style={{ color: m.accent }} />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-5 h-16 rounded-lg border border-border bg-surface-2/50 p-2.5" aria-hidden>
                <Preview k={m.key} accent={m.accent} />
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
