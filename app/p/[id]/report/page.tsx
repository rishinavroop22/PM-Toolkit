import { ModuleStub } from "@/components/common/ModuleStub";

export default function ReportPage() {
  return (
    <ModuleStub
      moduleKey="report"
      tabs={[
        {
          value: "report",
          label: "Printable report",
          phase: 3,
          summary: "A print-optimised A4 report of every module, with an editable executive summary.",
        },
      ]}
    />
  );
}
