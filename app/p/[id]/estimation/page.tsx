"use client";

import { Construction } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState } from "@/components/common/EmptyState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MODULES } from "@/components/shell/nav";
import { useTabParam } from "@/components/common/useTabParam";
import { FPTab } from "@/components/estimation/FPTab";
import { LOCTab } from "@/components/estimation/LOCTab";
import { CocomoTab } from "@/components/estimation/CocomoTab";
import { SoftwareEqTab } from "@/components/estimation/SoftwareEqTab";
import { CompareTab } from "@/components/estimation/CompareTab";

const TABS = [
  { value: "fp", label: "FP" },
  { value: "loc", label: "LOC" },
  { value: "cocomo", label: "COCOMO-II" },
  { value: "sweq", label: "Software Eq." },
  { value: "ucp", label: "Use Case Pts" },
  { value: "oo", label: "OO" },
  { value: "makebuy", label: "Make/Buy" },
  { value: "compare", label: "Compare" },
];

function Later({ what }: { what: string }) {
  return (
    <EmptyState icon={Construction} accent="var(--accent-estimation)" title={`${what} — coming in Phase 5`}>
      The calculation is already built and tested; the screen arrives with the Phase 5 extras.
    </EmptyState>
  );
}

export default function EstimationPage() {
  const mod = MODULES.find((m) => m.key === "estimation")!;
  const [tab, setTab] = useTabParam(TABS.map((t) => t.value));
  return (
    <>
      <PageHeader icon={mod.icon} accent={mod.accent} title={mod.label} description={mod.blurb} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Estimation methods">
          {TABS.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="fp"><FPTab /></TabsContent>
        <TabsContent value="loc"><LOCTab /></TabsContent>
        <TabsContent value="cocomo"><CocomoTab /></TabsContent>
        <TabsContent value="sweq"><SoftwareEqTab /></TabsContent>
        <TabsContent value="ucp"><Later what="Use Case Points" /></TabsContent>
        <TabsContent value="oo"><Later what="OO estimation" /></TabsContent>
        <TabsContent value="makebuy"><Later what="Make/Buy decision tree" /></TabsContent>
        <TabsContent value="compare"><CompareTab /></TabsContent>
      </Tabs>
    </>
  );
}
