"use client";

import { useMemo, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { createQuickBite } from "@/lib/sample/quickbite";
import { deriveProject } from "@/lib/derive";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";

/**
 * Floating mock dashboard with a parallax tilt that follows the pointer (SPEC §8 landing hero).
 * The figures are real: computed from the QuickBite sample by the same formulas as the app.
 */
export function HeroPreview() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [7, -7]), { stiffness: 150, damping: 20 });
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-9, 9]), { stiffness: 150, damping: 20 });

  const k = useMemo(() => {
    const p = createQuickBite();
    const d = deriveProject(p);
    return {
      effort: formatNumber(d.est.agreedPM, 2),
      quote: d.quote ? formatCurrency(d.quote.quote, p.currency) : "—",
      spi: d.sched.eva ? formatNumber(d.sched.eva.SPI, 2) : "—",
      cpi: d.sched.eva ? formatNumber(d.sched.eva.CPI, 2) : "—",
      done: d.sched.eva ? formatPercent(d.sched.eva.pctComplete, 0) : "—",
      tasks: p.schedule.tasks.map((t) => {
        const c = d.sched.cpm.ok ? d.sched.cpm.tasks[t.id] : null;
        return { id: t.id, name: t.name, es: c?.ES ?? 0, dur: t.duration, critical: !!c?.critical, pct: t.percentComplete };
      }),
      total: d.sched.cpm.ok ? d.sched.cpm.duration : 1,
    };
  }, []);

  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className="relative [perspective:1200px]" aria-hidden>
      <motion.div
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.35 }}
        className="relative"
      >
        <motion.div
          animate={reduce ? undefined : { y: [0, -8, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="card overflow-hidden border-border/80 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)]"
        >
          {/* window chrome */}
          <div className="flex items-center gap-1.5 border-b border-border px-4 py-2.5">
            <span className="size-2.5 rounded-full bg-danger/70" />
            <span className="size-2.5 rounded-full bg-warning/70" />
            <span className="size-2.5 rounded-full bg-success/70" />
            <span className="ml-3 truncate text-[11px] text-muted">QuickBite Food Ordering App · Overview</span>
          </div>

          <div className="grid gap-3 p-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Agreed effort", value: k.effort, unit: "PM" },
                { label: "Quote", value: k.quote },
                { label: "SPI", value: k.spi, warn: true },
                { label: "CPI", value: k.cpi, warn: true },
              ].map((t) => (
                <div key={t.label} className="rounded-lg border border-border bg-surface-2/60 p-3">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted">{t.label}</p>
                  <p className={`mt-1 truncate font-mono text-[15px] font-semibold tabular-nums ${t.warn ? "text-warning" : ""}`}>
                    {t.value}
                    {t.unit && <span className="ml-1 text-[10px] font-normal text-muted">{t.unit}</span>}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-border bg-surface-2/40 p-3">
              <div className="mb-2 flex items-center justify-between text-[10px] text-muted">
                <span className="font-medium uppercase tracking-wide">Schedule · critical path</span>
                <span>{k.done} complete</span>
              </div>
              <ul className="flex flex-col gap-1.5">
                {k.tasks.map((t, i) => (
                  <li key={t.id} className="grid grid-cols-[88px_1fr] items-center gap-2">
                    <span className="truncate text-[10px] text-muted">{t.name}</span>
                    <div className="relative h-3">
                      <motion.span
                        className={`absolute inset-y-0 rounded-[3px] ${t.critical ? "bg-danger/75" : "bg-[var(--accent-schedule)]/70"}`}
                        style={{ left: `${(t.es / k.total) * 100}%`, width: `${(t.dur / k.total) * 100}%`, originX: 0 }}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.5, delay: 0.7 + i * 0.06, ease: "easeOut" }}
                      >
                        <span className="absolute inset-y-0 left-0 rounded-[3px] bg-white/25" style={{ width: `${t.pct}%` }} />
                      </motion.span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>

        {/* floating AI chip, lifted off the card plane */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.3, duration: 0.35 }}
          style={reduce ? undefined : { z: 60 }}
          className="absolute -bottom-5 -left-4 hidden rounded-xl border border-ai/40 bg-surface px-3 py-2 text-[11px] shadow-lg sm:block"
        >
          <span className="font-medium text-ai">✦ AI</span> <span className="text-muted">Task D is on the critical path — move people from E.</span>
        </motion.div>
      </motion.div>
    </div>
  );
}
