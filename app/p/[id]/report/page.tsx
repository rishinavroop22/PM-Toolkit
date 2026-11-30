"use client";

import { PageHeader } from "@/components/common/PageHeader";
import { MODULES } from "@/components/shell/nav";
import { Report } from "@/components/report/Report";

export default function ReportPage() {
  const mod = MODULES.find((m) => m.key === "report")!;
  return (
    <>
      <div className="print:hidden">
        <PageHeader icon={mod.icon} accent={mod.accent} title={mod.label} description={mod.blurb} />
      </div>
      <Report />
    </>
  );
}
