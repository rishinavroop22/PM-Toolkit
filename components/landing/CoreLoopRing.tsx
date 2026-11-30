"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion, useSpring, useTransform } from "motion/react";

const STEPS = [
  { label: "Estimate", hint: "FP, LOC, COCOMO-II and more — then agree one number." },
  { label: "Schedule", hint: "Tasks and dependencies give the critical path." },
  { label: "Risks", hint: "Exposure above the cutoff becomes contingency." },
  { label: "Quote", hint: "Base cost + contingency = the price." },
  { label: "Track", hint: "Earned value shows schedule and cost health." },
  { label: "Measure", hint: "DRE and productivity from the actuals." },
  { label: "Baseline", hint: "Save it — the next estimate gets better." },
];

const R = 150;
const C = 200;

/** The seven-step core loop as an animated ring (SPEC §8 landing section 4). */
export function CoreLoopRing() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  // A step counter that only grows, so the pointer always turns forward (6 → 0 doesn't spin back).
  const [tick, setTick] = useState(0);
  const active = tick % STEPS.length;
  const setActive = (i: number) => setTick((t) => t + ((i - (t % STEPS.length) + STEPS.length) % STEPS.length));

  useEffect(() => {
    if (reduce || !inView) return;
    const t = setInterval(() => setTick((t) => t + 1), 1800);
    return () => clearInterval(t);
  }, [reduce, inView]);

  const pos = (i: number) => {
    const a = (i / STEPS.length) * Math.PI * 2 - Math.PI / 2;
    return { x: C + R * Math.cos(a), y: C + R * Math.sin(a) };
  };
  // Pointer: spring on the cumulative angle, converted to an end point (no SVG transform-origin pitfalls).
  const angle = useSpring(0, { stiffness: 120, damping: 18 });
  useEffect(() => {
    if (reduce) angle.jump((tick / STEPS.length) * Math.PI * 2);
    else angle.set((tick / STEPS.length) * Math.PI * 2);
  }, [tick, reduce, angle]);
  const px = useTransform(angle, (a) => C + (R - 22) * Math.sin(a));
  const py = useTransform(angle, (a) => C - (R - 22) * Math.cos(a));

  return (
    <section aria-labelledby="loop-h" className="grid items-center gap-10 py-16 lg:grid-cols-[1fr_minmax(0,440px)]">
      <div>
        <h2 id="loop-h" className="text-h1">The core loop</h2>
        <p className="mt-2 max-w-xl text-muted">
          A project moves around the same seven steps. Each one feeds the next, and the baseline you save at the end makes the next estimate more
          accurate.
        </p>
        <ol className="mt-6 flex flex-col gap-1">
          {STEPS.map((s, i) => (
            <li key={s.label}>
              <button
                type="button"
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                aria-current={active === i ? "step" : undefined}
                className={`flex w-full items-baseline gap-3 rounded-lg px-3 py-1.5 text-left transition-colors ${
                  active === i ? "bg-primary/10 text-text" : "text-muted hover:text-text"
                }`}
              >
                <span className="w-5 shrink-0 font-mono text-small">{i + 1}</span>
                <span className="text-[14px] font-medium">{s.label}</span>
                <span className="hidden truncate text-small font-normal sm:inline">{s.hint}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div ref={ref} className="mx-auto w-full max-w-[420px]" aria-hidden>
        <svg viewBox="-75 -5 550 410" className="h-auto w-full">
          <defs>
            <linearGradient id="loop-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--primary)" />
              <stop offset="100%" stopColor="var(--primary-2)" />
            </linearGradient>
          </defs>
          <circle cx={C} cy={C} r={R} fill="none" stroke="var(--border)" strokeWidth="2" />
          <motion.circle
            cx={C}
            cy={C}
            r={R}
            fill="none"
            stroke="url(#loop-grad)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`80 ${2 * Math.PI * R - 80}`}
            transform={`rotate(-90 ${C} ${C})`}
            initial={{ strokeDashoffset: 0 }}
            animate={reduce ? undefined : { strokeDashoffset: -2 * Math.PI * R }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
          />
          {/* pointer from the centre to the active step */}
          <motion.line x1={C} y1={C} x2={px} y2={py} stroke="color-mix(in srgb, var(--primary) 40%, transparent)" strokeWidth="1.5" strokeDasharray="3 4" />
          {STEPS.map((s, i) => {
            const p = pos(i);
            const on = i === active;
            return (
              <g key={s.label}>
                <motion.circle
                  cx={p.x}
                  cy={p.y}
                  r={on ? 20 : 15}
                  fill={on ? "var(--primary)" : "var(--surface)"}
                  stroke={on ? "var(--primary)" : "var(--border)"}
                  strokeWidth="2"
                  animate={{ r: on ? 20 : 15 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                />
                <text x={p.x} y={p.y + 4} textAnchor="middle" className="font-mono" fontSize="12" fontWeight="600" fill={on ? "#fff" : "var(--muted)"}>
                  {i + 1}
                </text>
                <text
                  x={p.x + (p.x - C) * 0.28}
                  y={p.y + (p.y - C) * 0.28 + 4}
                  textAnchor={Math.abs(p.x - C) < 10 ? "middle" : p.x > C ? "start" : "end"}
                  fontSize="13"
                  fontWeight={on ? 600 : 500}
                  fill={on ? "var(--text)" : "var(--muted)"}
                >
                  {s.label}
                </text>
              </g>
            );
          })}
          <text x={C} y={C - 6} textAnchor="middle" fontSize="13" fill="var(--muted)">
            step {active + 1} of 7
          </text>
          <text x={C} y={C + 16} textAnchor="middle" fontSize="18" fontWeight="600" fill="var(--text)">
            {STEPS[active].label}
          </text>
        </svg>
      </div>
    </section>
  );
}
