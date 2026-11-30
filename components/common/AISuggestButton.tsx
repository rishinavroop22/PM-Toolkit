"use client";

import { LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { AI_OFF_MESSAGE, useAIStatus } from "@/lib/ai/useAI";
import { cn } from "@/lib/utils";

/**
 * "✨" AI action button with an animated gradient border (SPEC §8). Disabled with the spec's tooltip when no
 * API key is configured, so the app stays fully usable without AI.
 */
export function AISuggestButton({
  label = "Suggest with AI",
  onClick,
  loading = false,
  loadingLabel,
  size = "md",
  hint,
  className,
}: {
  label?: string;
  onClick?: () => void;
  loading?: boolean;
  loadingLabel?: string;
  size?: "sm" | "md";
  /** Tooltip when enabled. */
  hint?: string;
  className?: string;
}) {
  const { enabled } = useAIStatus();
  const off = enabled !== true;

  const button = (
    <Button
      type="button"
      size={size}
      variant="ghost"
      disabled={off || loading || !onClick}
      aria-busy={loading}
      onClick={onClick}
      className={cn("text-ai hover:bg-ai/10 hover:text-ai", !off && "ai-border", off && "pointer-events-none border border-border", className)}
    >
      {loading ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
      {loading ? (loadingLabel ?? "Thinking…") : label}
    </Button>
  );

  if (off) {
    return (
      <Tooltip content={enabled === null ? "Checking the AI assistant…" : AI_OFF_MESSAGE}>
        <span tabIndex={0} className="inline-flex rounded-lg">
          {button}
        </span>
      </Tooltip>
    );
  }
  return hint ? <Tooltip content={hint}>{button}</Tooltip> : button;
}

/** Shimmer placeholder rows shown while the assistant is working (SPEC §6 rule 4). */
export function AISkeleton({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)} aria-busy="true" aria-label="AI assistant is working">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="ai-shimmer h-9 rounded-lg" style={{ width: `${92 - ((i * 17) % 30)}%` }} />
      ))}
    </div>
  );
}
