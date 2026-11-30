"use client";

import { motion } from "motion/react";
import { Calculator, Check, Sparkles } from "lucide-react";

const STEPS = [
  {
    icon: Sparkles,
    tone: "var(--accent-ai)",
    title: "AI suggests",
    body: "Function point items, modules, risks, RMMM plans and plain-language status notes — each with its reason, arriving as faded drafts.",
  },
  {
    icon: Calculator,
    tone: "var(--primary)",
    title: "Formulas calculate",
    body: "Every number on screen comes from a tested textbook formula. The assistant never computes a figure you see.",
  },
  {
    icon: Check,
    tone: "var(--success)",
    title: "You approve",
    body: "Drafts are left out of every calculation until you edit or approve them. Without an API key, the whole app still works.",
  },
];

/** "AI suggests, formulas calculate, you approve." (SPEC §8 landing section 3). */
export function AISection() {
  return (
    <section aria-labelledby="ai-h" className="py-16">
      <h2 id="ai-h" className="text-h1">
        <span className="text-ai">AI suggests</span>, formulas calculate, <span className="text-success">you approve</span>.
      </h2>
      <p className="mt-2 max-w-2xl text-muted">Human-in-the-loop by design: the assistant speeds up the typing, never the judgement.</p>
      <ol className="relative mt-8 grid gap-4 md:grid-cols-3">
        {/* connecting line behind the three steps */}
        <span aria-hidden className="absolute left-[16%] right-[16%] top-[38px] hidden h-px bg-gradient-to-r from-[var(--accent-ai)] via-[var(--primary)] to-[var(--success)] opacity-40 md:block" />
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.li
              key={s.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.35, delay: i * 0.12 }}
              className="card relative p-5"
            >
              <span
                className="grid size-10 place-items-center rounded-xl border"
                style={{ color: s.tone, borderColor: `color-mix(in srgb, ${s.tone} 35%, transparent)`, background: `color-mix(in srgb, ${s.tone} 10%, var(--surface))` }}
              >
                <Icon className="size-5" />
              </span>
              <h3 className="mt-4 text-h3">
                <span className="mr-2 font-mono text-small text-muted">{i + 1}</span>
                {s.title}
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{s.body}</p>
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}
