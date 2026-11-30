"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";

/**
 * Placeholder AI button. Phase 4 wires it to /api/ai/* and the gradient-border styling; until then it
 * is disabled with an explanation, so the human-in-the-loop slot is visible in the layout.
 */
export function AISuggestButton({ label = "Suggest with AI" }: { label?: string }) {
  return (
    <Tooltip content="AI suggestions arrive in Phase 4 — they will suggest inputs for you to approve.">
      <span tabIndex={0} className="inline-flex rounded-lg">
        <Button disabled className="pointer-events-none text-ai">
          <Sparkles /> {label}
        </Button>
      </span>
    </Tooltip>
  );
}
