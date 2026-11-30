"use client";

import { PageHeader } from "@/components/common/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MODULES } from "@/components/shell/nav";
import { useTabParam } from "@/components/common/useTabParam";
import { FPTab } from "@/components/estimation/FPTab";
import { LOCTab } from "@/components/estimation/LOCTab";
import { CocomoTab } from "@/components/estimation/CocomoTab";
import { SoftwareEqTab } from "@/components/estimation/SoftwareEqTab";
import { CompareTab } from "@/components/estimation/CompareTab";
import { UCPTab } from "@/components/estimation/UCPTab";
import { OOTab } from "@/components/estimation/OOTab";
import { MakeBuyTab } from "@/components/estimation/MakeBuyTab";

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
        <TabsContent value="ucp"><UCPTab /></TabsContent>
        <TabsContent value="oo"><OOTab /></TabsContent>
        <TabsContent value="makebuy"><MakeBuyTab /></TabsContent>
        <TabsContent value="compare"><CompareTab /></TabsContent>
      </Tabs>
    </>
  );
}
