import { ModuleStub } from "@/components/common/ModuleStub";

export default function EstimationPage() {
  return (
    <ModuleStub
      moduleKey="estimation"
      tabs={[
        { value: "fp", label: "FP", phase: 2, summary: "Count EI/EO/EQ/ILF/EIF items, rate the 14 general system characteristics, get FP, effort and cost." },
        { value: "loc", label: "LOC", phase: 2, summary: "Three-point (optimistic / likely / pessimistic) size per module, then effort and cost." },
        { value: "cocomo", label: "COCOMO-II", phase: 2, summary: "Post-architecture (scale factors + effort multipliers) and application-composition (object points)." },
        { value: "sweq", label: "Software Eq.", phase: 2, summary: "Putnam's software equation: minimum development time and effort." },
        { value: "ucp", label: "Use Case Pts", phase: 5, summary: "Use case points with technical and environmental factors." },
        { value: "oo", label: "OO", phase: 5, summary: "Lorenz & Kidd class-based estimation." },
        { value: "makebuy", label: "Make/Buy", phase: 5, summary: "Decision tree of build / reuse / buy / contract with expected costs." },
        { value: "compare", label: "Compare", phase: 2, summary: "Side-by-side estimates, spread warning, and the agreed estimate that feeds the quote." },
      ]}
    />
  );
}
