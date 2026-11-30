"use client";

import { useShallow } from "zustand/react/shallow";
import { History } from "lucide-react";
import { useProjects } from "@/lib/store/projects";
import { baselineAverages } from "@/lib/calc/metrics";
import { round } from "@/lib/calc/util";
import { NumberInput } from "./NumberInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

/**
 * Productivity input (FP/PM or LOC/PM) that can take its default from the baseline average and
 * shows a "from baseline" badge when it does (SPEC §5.1b, §5.4 — closing the loop).
 */
export function ProductivityField({
  id,
  label,
  value,
  onChange,
  kind,
  unit,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
  kind: "loc" | "fp";
  unit: string;
}) {
  const baselines = useProjects(useShallow((s) => s.baselines));
  const avg = baselineAverages(baselines);
  const raw = kind === "loc" ? avg.locPerPM : avg.fpPerPM;
  const base = Number.isFinite(raw) ? round(raw, kind === "loc" ? 0 : 2) : NaN;
  const fromBaseline = Number.isFinite(base) && Math.abs(value - base) < 1e-9;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <Label htmlFor={id}>{label}</Label>
        {fromBaseline && (
          <Badge tone="success">
            <History /> from baseline
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-2">
        <NumberInput id={id} value={value} onChange={onChange} min={0.01} step={kind === "loc" ? 10 : 0.5} suffix={unit} className="w-40" />
        {Number.isFinite(base) && !fromBaseline && (
          <Button size="sm" variant="ghost" onClick={() => onChange(base)}>
            Use baseline avg ({base})
          </Button>
        )}
      </div>
    </div>
  );
}
