import { ModuleStub } from "@/components/common/ModuleStub";

export default function RisksPage() {
  return (
    <ModuleStub
      moduleKey="risks"
      tabs={[
        { value: "table", label: "Risk table", phase: 2, summary: "Risks sorted by exposure with a draggable cutoff line; managed exposure becomes the quote's contingency." },
        { value: "matrix", label: "Matrix", phase: 2, summary: "Probability × impact heat grid." },
        { value: "rmmm", label: "RMMM plan", phase: 2, summary: "Mitigation, monitoring and management plan for each managed risk." },
      ]}
    />
  );
}
