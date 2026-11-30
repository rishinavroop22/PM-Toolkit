"use client";

import { PageHeader } from "@/components/common/PageHeader";
import { useTabParam } from "@/components/common/useTabParam";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MODULES } from "@/components/shell/nav";
import { RiskTable } from "@/components/risks/RiskTable";
import { RiskMatrix } from "@/components/risks/RiskMatrix";
import { RMMMPlan } from "@/components/risks/RMMMPlan";

const TABS = [
  { value: "table", label: "Risk table" },
  { value: "matrix", label: "Matrix" },
  { value: "rmmm", label: "RMMM plan" },
];

export default function RisksPage() {
  const mod = MODULES.find((m) => m.key === "risks")!;
  const [tab, setTab] = useTabParam(TABS.map((t) => t.value));
  return (
    <>
      <PageHeader icon={mod.icon} accent={mod.accent} title={mod.label} description={mod.blurb} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Risk sections">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="table">
          <RiskTable />
        </TabsContent>
        <TabsContent value="matrix">
          <RiskMatrix />
        </TabsContent>
        <TabsContent value="rmmm">
          <RMMMPlan />
        </TabsContent>
      </Tabs>
    </>
  );
}
