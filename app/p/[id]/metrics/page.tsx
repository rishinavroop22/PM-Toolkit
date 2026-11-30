"use client";

import { PageHeader } from "@/components/common/PageHeader";
import { useTabParam } from "@/components/common/useTabParam";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MODULES } from "@/components/shell/nav";
import { ProjectMetrics } from "@/components/metrics/ProjectMetrics";
import { Baselines } from "@/components/metrics/Baselines";

const TABS = [
  { value: "project", label: "Project metrics" },
  { value: "baselines", label: "Baselines" },
];

export default function MetricsPage() {
  const mod = MODULES.find((m) => m.key === "metrics")!;
  const [tab, setTab] = useTabParam(TABS.map((t) => t.value));
  return (
    <>
      <PageHeader icon={mod.icon} accent={mod.accent} title={mod.label} description={mod.blurb} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Metrics sections">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="project">
          <ProjectMetrics />
        </TabsContent>
        <TabsContent value="baselines">
          <Baselines />
        </TabsContent>
      </Tabs>
    </>
  );
}
