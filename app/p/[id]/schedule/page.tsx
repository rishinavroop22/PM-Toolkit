"use client";

import { useMemo } from "react";
import { ChartGantt, Network } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { SectionCard } from "@/components/common/SectionCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Callout } from "@/components/common/Callout";
import { useProject } from "@/components/common/useProject";
import { useTabParam } from "@/components/common/useTabParam";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MODULES } from "@/components/shell/nav";
import { TasksTab, issueText } from "@/components/schedule/TasksTab";
import { Gantt } from "@/components/schedule/Gantt";
import { NetworkView } from "@/components/schedule/NetworkView";
import { EffortTab } from "@/components/schedule/EffortTab";
import { EVATab } from "@/components/schedule/EVATab";
import { deriveSchedule } from "@/lib/derive";

const TABS = [
  { value: "tasks", label: "Tasks" },
  { value: "gantt", label: "Gantt" },
  { value: "network", label: "Network" },
  { value: "effort", label: "Effort split" },
  { value: "eva", label: "EVA" },
];

function CPMGate({ children, icon }: { children: (d: ReturnType<typeof deriveSchedule> & { cpm: { ok: true } }) => React.ReactNode; icon: typeof ChartGantt }) {
  const { project } = useProject();
  const d = useMemo(() => deriveSchedule(project), [project]);
  if (project.schedule.tasks.length === 0)
    return (
      <EmptyState icon={icon} accent="var(--accent-schedule)" title="No tasks yet">
        Add tasks on the Tasks tab and the chart builds itself.
      </EmptyState>
    );
  if (!d.cpm.ok) {
    const names = new Map(project.schedule.tasks.map((t) => [t.id, t.name]));
    return (
      <div className="flex flex-col gap-2">
        {d.cpm.issues.map((i, k) => (
          <Callout key={k} tone="danger">
            {issueText(i, names)}
          </Callout>
        ))}
      </div>
    );
  }
  return <>{children(d as ReturnType<typeof deriveSchedule> & { cpm: { ok: true } })}</>;
}

export default function SchedulePage() {
  const mod = MODULES.find((m) => m.key === "schedule")!;
  const [tab, setTab] = useTabParam(TABS.map((t) => t.value));
  const { project } = useProject();

  return (
    <>
      <PageHeader icon={mod.icon} accent={mod.accent} title={mod.label} description={mod.blurb} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Schedule sections">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="tasks">
          <TasksTab />
        </TabsContent>
        <TabsContent value="gantt">
          <CPMGate icon={ChartGantt}>
            {(d) => (
              <SectionCard
                title="Gantt chart"
                description={`Critical path: ${d.cpm.criticalPaths.map((p) => p.join(" → ")).join("  |  ") || "—"} · ${d.cpm.duration} ${project.durationUnit}`}
              >
                <Gantt
                  tasks={project.schedule.tasks}
                  cpm={d.cpm.tasks}
                  duration={d.cpm.duration}
                  startDate={project.startDate}
                  unit={project.durationUnit}
                  statusT={project.schedule.statusDate ? d.statusT : undefined}
                />
              </SectionCard>
            )}
          </CPMGate>
        </TabsContent>
        <TabsContent value="network">
          <CPMGate icon={Network}>
            {(d) => (
              <SectionCard title="Network diagram" description="Activity on node. Arrows run from a task to the tasks that depend on it.">
                <NetworkView tasks={project.schedule.tasks} cpm={d.cpm.tasks} criticalEdges={d.cpm.criticalEdges} />
              </SectionCard>
            )}
          </CPMGate>
        </TabsContent>
        <TabsContent value="effort">
          <EffortTab />
        </TabsContent>
        <TabsContent value="eva">
          <EVATab />
        </TabsContent>
      </Tabs>
    </>
  );
}
