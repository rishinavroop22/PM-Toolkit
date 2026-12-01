"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { useProjects } from "@/lib/store/projects";
import type { ProjectDerived } from "@/lib/derive";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface LoopStep {
  key: string;
  label: string;
  href: string;
  done: boolean;
  hint: string;
}

/** The seven core-loop steps (SPEC §1, §5.5), each ticked when the project has data for it. */
export function useLoopSteps(project: Project, d: ProjectDerived): LoopStep[] {
  const hasBaseline = useProjects((s) => s.baselines.some((b) => b.projectName === project.name));
  const base = `/p/${project.id}`;
  return [
    { key: "estimate", label: "Estimate", href: `${base}/estimation#fp`, done: d.est.methods.length > 0, hint: "Size and effort from FP, LOC or COCOMO-II" },
    { key: "schedule", label: "Schedule", href: `${base}/schedule#tasks`, done: d.sched.cpm.ok && project.schedule.tasks.length > 0, hint: "Tasks, dependencies and the critical path" },
    { key: "risks", label: "Risks", href: `${base}/risks#table`, done: d.risks.sorted.length > 0, hint: "Exposure and the managed-risk cutoff" },
    { key: "quote", label: "Quote", href: `${base}/estimation#compare`, done: d.quote !== null, hint: "Agree an estimate: base cost + contingency" },
    { key: "track", label: "Track", href: `${base}/schedule#eva`, done: d.sched.eva !== null, hint: "Earned value against the plan" },
    { key: "measure", label: "Measure", href: `${base}/metrics#project`, done: d.metrics !== null, hint: "DRE and productivity from actuals" },
    { key: "baseline", label: "Baseline", href: `${base}/metrics#baselines`, done: hasBaseline, hint: "Save metrics to sharpen the next estimate" },
  ];
}

export function CoreLoop({ steps }: { steps: LoopStep[] }) {
  const reduce = useReducedMotion();
  const next = steps.findIndex((s) => !s.done);
  const doneCount = steps.filter((s) => s.done).length;
  // The rail fills up to the last consecutive completed step.
  const run = next === -1 ? steps.length - 1 : Math.max(0, next - 1);
  const fill = steps.length > 1 ? (run / (steps.length - 1)) * 100 : 0;

  return (
    <nav aria-label="Core loop" className="card px-5 pb-4 pt-4">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold leading-6 tracking-[-0.01em]">Core loop</h2>
        <p className="text-small font-normal text-muted">
          {doneCount} of {steps.length} steps have data
          {next !== -1 && (
            <>
              {" "}
              · next: <span className="font-medium text-text">{steps[next].label}</span>
            </>
          )}
        </p>
      </div>
      <div className="overflow-x-auto pb-1">
        <div className="relative min-w-[640px]">
          <span aria-hidden className="absolute left-[calc(100%/14)] right-[calc(100%/14)] top-4 h-0.5 rounded bg-border" />
          <motion.span
            aria-hidden
            className="absolute left-[calc(100%/14)] top-4 h-0.5 origin-left rounded bg-primary"
            style={{ width: `calc((100% - 100% / 7) * ${fill / 100})` }}
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
          <ol className="relative grid grid-cols-7">
          {steps.map((s, i) => (
            <li key={s.key} className="relative flex flex-col items-center">
              <Link
                href={s.href}
                title={s.hint}
                aria-label={`${s.label}: ${s.done ? "done" : "not started"}. ${s.hint}`}
                className="group flex flex-col items-center gap-2 rounded-lg px-1 outline-offset-4"
              >
                <motion.span
                  initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.25, delay: i * 0.04 }}
                  className={cn(
                    "relative grid size-8 place-items-center rounded-full border-2 font-mono text-[12px] font-semibold transition-colors",
                    s.done
                      ? "border-primary bg-primary text-white"
                      : i === next
                        ? "border-primary bg-surface text-primary-fg"
                        : "border-border bg-surface text-muted group-hover:border-muted",
                  )}
                >
                  {s.done ? <Check className="size-4" strokeWidth={2.5} /> : i + 1}
                  {i === next && !reduce && (
                    <span aria-hidden className="absolute inset-0 -m-1 animate-ping rounded-full border border-primary/40 [animation-duration:2.4s]" />
                  )}
                </motion.span>
                <span className={cn("text-[13px] font-medium transition-colors", s.done || i === next ? "text-text" : "text-muted group-hover:text-text")}>
                  {s.label}
                </span>
              </Link>
            </li>
          ))}
          </ol>
        </div>
      </div>
    </nav>
  );
}
