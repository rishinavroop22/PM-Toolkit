"use client";

import { Construction } from "lucide-react";
import { PageHeader } from "./PageHeader";
import { EmptyState } from "./EmptyState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MODULES } from "@/components/shell/nav";

export interface StubTab {
  value: string;
  label: string;
  summary: string;
  phase: number;
}

/** Placeholder module page for Phase 0: header + the tab structure from the spec. */
export function ModuleStub({ moduleKey, tabs }: { moduleKey: string; tabs: StubTab[] }) {
  const mod = MODULES.find((m) => m.key === moduleKey)!;
  return (
    <>
      <PageHeader icon={mod.icon} accent={mod.accent} title={mod.label} description={mod.blurb} />
      {tabs.length > 1 ? (
        <Tabs defaultValue={tabs[0].value}>
          <TabsList aria-label={`${mod.label} sections`}>
            {tabs.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {tabs.map((t) => (
            <TabsContent key={t.value} value={t.value}>
              <StubBody tab={t} accent={mod.accent} />
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <StubBody tab={tabs[0]} accent={mod.accent} />
      )}
    </>
  );
}

function StubBody({ tab, accent }: { tab: StubTab; accent: string }) {
  return (
    <EmptyState icon={Construction} accent={accent} title={`${tab.label} — coming in Phase ${tab.phase}`}>
      {tab.summary}
    </EmptyState>
  );
}
