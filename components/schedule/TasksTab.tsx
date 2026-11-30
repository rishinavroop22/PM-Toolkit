"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ListTodo, Plus, Trash } from "lucide-react";
import { useProject } from "@/components/common/useProject";
import { SectionCard } from "@/components/common/SectionCard";
import { NumberInput } from "@/components/common/NumberInput";
import { EmptyState } from "@/components/common/EmptyState";
import { Callout } from "@/components/common/Callout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { computeCPM, offsetToDate, type ValidationIssue } from "@/lib/calc/cpm";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Phase, Task } from "@/lib/types";
import { fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const PHASES: { value: Phase; label: string }[] = [
  { value: "planning", label: "Planning" },
  { value: "analysis", label: "Analysis" },
  { value: "design", label: "Design" },
  { value: "coding", label: "Coding" },
  { value: "testing", label: "Testing" },
  { value: "deployment", label: "Deployment" },
];

function nextTaskId(tasks: Task[]): string {
  const used = new Set(tasks.map((t) => t.id));
  for (let i = 0; i < 26; i++) {
    const id = String.fromCharCode(65 + i);
    if (!used.has(id)) return id;
  }
  let n = tasks.length + 1;
  while (used.has(`T${n}`)) n++;
  return `T${n}`;
}

export function issueText(issue: ValidationIssue, names: Map<string, string>): string {
  const nm = (id: string) => `${id}${names.get(id) ? ` (${names.get(id)})` : ""}`;
  switch (issue.kind) {
    case "cycle":
      return `Tasks ${[...issue.cycle, issue.cycle[0]].join(" → ")} depend on each other in a loop. Remove one of these dependencies.`;
    case "selfDependency":
      return `Task ${nm(issue.taskId)} depends on itself.`;
    case "unknownDependency":
      return `Task ${nm(issue.taskId)} depends on “${issue.dependsOn}”, which doesn't exist.`;
  }
}

export function TasksTab() {
  const { project, mutate } = useProject();
  const tasks = project.schedule.tasks;
  const cpm = useMemo(() => computeCPM(tasks), [tasks]);
  const names = new Map(tasks.map((t) => [t.id, t.name]));
  const unit = project.durationUnit;
  const c = project.currency;

  const add = () =>
    mutate((d) => {
      const id = nextTaskId(d.schedule.tasks);
      const last = d.schedule.tasks.at(-1);
      d.schedule.tasks.push({
        id,
        name: "",
        duration: 1,
        dependsOn: last ? [last.id] : [],
        phase: last?.phase ?? "planning",
        budget: 0,
        actualCost: 0,
        percentComplete: 0,
      });
    });
  const patch = (id: string, p: Partial<Task>) =>
    mutate((d) => {
      const t = d.schedule.tasks.find((x) => x.id === id);
      if (t) Object.assign(t, p);
    });
  const remove = (id: string) =>
    mutate((d) => {
      d.schedule.tasks = d.schedule.tasks.filter((t) => t.id !== id);
      for (const t of d.schedule.tasks) t.dependsOn = t.dependsOn.filter((x) => x !== id);
    });

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={ListTodo}
        accent="var(--accent-schedule)"
        title="No tasks yet"
        actions={
          <Button onClick={add}>
            <Plus /> Add manually
          </Button>
        }
      >
        Add the work breakdown: each task&apos;s duration, what it depends on, its budget and progress.
      </EmptyState>
    );
  }

  const totalBudget = tasks.reduce((a, t) => a + t.budget, 0);
  const totalActual = tasks.reduce((a, t) => a + t.actualCost, 0);

  return (
    <div className="flex flex-col gap-4">
      {!cpm.ok &&
        cpm.issues.map((iss, i) => (
          <Callout key={i} tone="danger" title={iss.kind === "cycle" ? "Dependency cycle" : "Invalid dependency"}>
            {issueText(iss, names)}
          </Callout>
        ))}
      <SectionCard
        title="Tasks"
        description={`Durations in ${unit}. Start and finish dates come from the critical path calculation and the project start date.`}
        actions={
          <>
            {cpm.ok && (
              <span className="text-small font-normal text-muted">
                Project duration{" "}
                <span className="font-mono font-semibold text-text">
                  {cpm.duration} {unit}
                </span>
              </span>
            )}
            <Button size="sm" onClick={add}>
              <Plus /> Add task
            </Button>
          </>
        }
        bodyClassName="px-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] text-[13px]">
            <caption className="sr-only">Task list</caption>
            <thead>
              <tr className="border-b border-border text-left text-small text-muted">
                <th className="w-12 py-2 pl-5 pr-2 font-medium">ID</th>
                <th className="px-2 py-2 font-medium">Task</th>
                <th className="w-24 px-2 py-2 font-medium">Duration</th>
                <th className="w-36 px-2 py-2 font-medium">Depends on</th>
                <th className="w-32 px-2 py-2 font-medium">Assignee</th>
                <th className="w-36 px-2 py-2 font-medium">Phase</th>
                <th className="w-32 px-2 py-2 font-medium">Budget</th>
                <th className="w-32 px-2 py-2 font-medium">Actual cost</th>
                <th className="w-24 px-2 py-2 font-medium">% done</th>
                <th className="w-40 px-2 py-2 font-medium">Dates</th>
                <th className="w-12 pr-5" />
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {tasks.map((t) => {
                  const ct = cpm.ok ? cpm.tasks[t.id] : undefined;
                  const others = tasks.filter((o) => o.id !== t.id);
                  return (
                    <motion.tr
                      key={t.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="border-b border-border/60 align-middle"
                    >
                      <td className="py-2 pl-5 pr-2">
                        <span className="flex items-center gap-1.5 font-mono font-semibold">
                          {t.id}
                          {ct?.critical && <span className="size-1.5 rounded-full bg-danger" title="On the critical path" />}
                        </span>
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={t.name}
                          onChange={(e) => patch(t.id, { name: e.target.value })}
                          placeholder="Task name"
                          aria-label={`Name of task ${t.id}`}
                          aria-invalid={t.name.trim() === ""}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <NumberInput value={t.duration} aria-label={`Duration of ${t.id}`} onChange={(n) => patch(t.id, { duration: n })} />
                      </td>
                      <td className="px-2 py-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            className={cn(fieldClass, "flex items-center justify-between gap-1 font-mono")}
                            aria-label={`Dependencies of ${t.id}`}
                          >
                            <span className="truncate">{t.dependsOn.length ? t.dependsOn.join(", ") : <span className="font-sans text-muted">None</span>}</span>
                            <ChevronDown className="size-4 shrink-0 text-muted" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="max-h-72 w-64 overflow-y-auto">
                            <DropdownMenuLabel>{t.id} depends on…</DropdownMenuLabel>
                            {others.map((o) => (
                              <DropdownMenuCheckboxItem
                                key={o.id}
                                checked={t.dependsOn.includes(o.id)}
                                onSelect={(e) => e.preventDefault()}
                                onCheckedChange={(checked) =>
                                  patch(t.id, {
                                    dependsOn: checked ? [...t.dependsOn, o.id] : t.dependsOn.filter((x) => x !== o.id),
                                  })
                                }
                              >
                                <span className="font-mono">{o.id}</span>
                                <span className="truncate text-muted">{o.name}</span>
                              </DropdownMenuCheckboxItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                      <td className="px-2 py-2">
                        <Input value={t.assignee ?? ""} onChange={(e) => patch(t.id, { assignee: e.target.value || undefined })} aria-label={`Assignee of ${t.id}`} placeholder="—" />
                      </td>
                      <td className="px-2 py-2">
                        <Select value={t.phase} onValueChange={(v) => patch(t.id, { phase: v as Phase })}>
                          <SelectTrigger aria-label={`Phase of ${t.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PHASES.map((p) => (
                              <SelectItem key={p.value} value={p.value}>
                                {p.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-2 py-2">
                        <NumberInput value={t.budget} step={10000} aria-label={`Budget of ${t.id}`} onChange={(n) => patch(t.id, { budget: n })} />
                      </td>
                      <td className="px-2 py-2">
                        <NumberInput value={t.actualCost} step={10000} aria-label={`Actual cost of ${t.id}`} onChange={(n) => patch(t.id, { actualCost: n })} />
                      </td>
                      <td className="px-2 py-2">
                        <NumberInput value={t.percentComplete} max={100} step={5} suffix="%" aria-label={`Percent complete of ${t.id}`} onChange={(n) => patch(t.id, { percentComplete: n })} />
                      </td>
                      <td className="px-2 py-2 text-small font-normal text-muted">
                        {ct ? (
                          <>
                            {formatDate(offsetToDate(project.startDate, ct.ES, unit))} →<br />
                            {formatDate(offsetToDate(project.startDate, ct.EF, unit))}
                            {ct.slack > 0 && (
                              <Badge className="ml-1" tone="neutral">
                                slack {ct.slack}
                              </Badge>
                            )}
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2 pr-5">
                        <Button size="icon-sm" variant="ghost" aria-label={`Delete task ${t.id}`} onClick={() => remove(t.id)}>
                          <Trash />
                        </Button>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
            <tfoot>
              <tr className="text-small text-muted">
                <td colSpan={6} className="py-2 pl-5 text-right font-medium">
                  Totals (BAC / actual)
                </td>
                <td className="px-2 py-2 font-mono tabular-nums text-text">{formatCurrency(totalBudget, c)}</td>
                <td className="px-2 py-2 font-mono tabular-nums text-text">{formatCurrency(totalActual, c)}</td>
                <td colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
