import { ModuleStub } from "@/components/common/ModuleStub";

export default function SchedulePage() {
  return (
    <ModuleStub
      moduleKey="schedule"
      tabs={[
        { value: "tasks", label: "Tasks", phase: 2, summary: "Editable task table with dependencies, budgets and progress; cycle detection." },
        { value: "gantt", label: "Gantt", phase: 2, summary: "Animated Gantt with the critical path highlighted and slack shown." },
        { value: "network", label: "Network", phase: 2, summary: "Activity-on-node network diagram laid out by early start." },
        { value: "effort", label: "Effort split", phase: 2, summary: "40-20-40 effort distribution check and schedule compression what-if." },
        { value: "eva", label: "EVA", phase: 2, summary: "Earned value analysis — SPI, CPI, EAC and S-curves." },
      ]}
    />
  );
}
