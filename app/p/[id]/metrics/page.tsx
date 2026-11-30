import { ModuleStub } from "@/components/common/ModuleStub";

export default function MetricsPage() {
  return (
    <ModuleStub
      moduleKey="metrics"
      tabs={[
        { value: "project", label: "Project metrics", phase: 2, summary: "DRE, size- and function-oriented metrics, and estimate vs actual." },
        { value: "baselines", label: "Baselines", phase: 2, summary: "Saved baselines, averages and trends — they feed productivity back into estimation." },
      ]}
    />
  );
}
