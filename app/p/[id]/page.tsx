import { ModuleStub } from "@/components/common/ModuleStub";

export default function OverviewPage() {
  return (
    <ModuleStub
      moduleKey="overview"
      tabs={[
        {
          value: "overview",
          label: "Overview dashboard",
          phase: 3,
          summary:
            "KPI cards, the core-loop stepper, the quote card (base cost + risk contingency), mini Gantt, top risks and the EVA status chip.",
        },
      ]}
    />
  );
}
