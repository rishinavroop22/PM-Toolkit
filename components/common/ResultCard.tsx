"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Sigma } from "lucide-react";
import { AnimatedNumber } from "./AnimatedNumber";
import { Tex } from "./Tex";
import { cn } from "@/lib/utils";

export interface WorkingStep {
  label?: string;
  /** TeX: the formula, then substituted numbers, e.g. "FP = UFP \\times VAF = 209 \\times 1.07 = 223.63" */
  tex: string;
}

type Tone = "default" | "success" | "warning" | "danger";

const toneClass: Record<Tone, string> = {
  default: "text-text",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

/** A result with a live, animated value and a "Show working" toggle (SPEC §5). */
export function ResultCard({
  label,
  value,
  format,
  unit,
  hint,
  tone = "default",
  working,
  emphasis = false,
  className,
  badge,
}: {
  label: string;
  value: number;
  format: (n: number) => string;
  unit?: string;
  hint?: React.ReactNode;
  tone?: Tone;
  working?: WorkingStep[];
  emphasis?: boolean;
  className?: string;
  badge?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={cn("card flex flex-col p-4", emphasis && "border-[color-mix(in_srgb,var(--primary)_40%,var(--border))]", className)}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-small text-muted">{label}</span>
        {badge}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <AnimatedNumber
          value={value}
          format={format}
          className={cn(
            "font-mono font-semibold tabular-nums tracking-[-0.02em]",
            emphasis ? "text-[30px] leading-9" : "text-[22px] leading-7",
            toneClass[tone],
          )}
        />
        {unit && <span className="text-small text-muted">{unit}</span>}
      </div>
      {hint && <div className="mt-1 text-small font-normal text-muted">{hint}</div>}
      {working && working.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={id}
            className="mt-3 inline-flex w-fit items-center gap-1 rounded-md text-small text-muted transition-colors hover:text-text"
          >
            <Sigma className="size-3.5" />
            {open ? "Hide working" : "Show working"}
            <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
          </button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.ol
                id={id}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <div className="mt-2 flex flex-col gap-2 border-t border-border pt-3">
                  {working.map((s, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: i * 0.06 }}
                      className="overflow-x-auto text-[13px]"
                    >
                      {s.label && <div className="mb-0.5 text-small font-normal text-muted">{s.label}</div>}
                      <Tex tex={s.tex} />
                    </motion.li>
                  ))}
                </div>
              </motion.ol>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
