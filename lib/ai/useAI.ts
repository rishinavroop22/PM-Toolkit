"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { create } from "zustand";

export const AI_OFF_MESSAGE = "AI assistant not configured — add ANTHROPIC_API_KEY";

// ── /api/ai/status, fetched once per page load and shared ─────────────────
const useAIStatusStore = create<{ enabled: boolean | null; model: string | null }>(() => ({ enabled: null, model: null }));
let statusRequest: Promise<void> | null = null;

function loadStatus() {
  statusRequest ??= fetch("/api/ai/status")
    .then((r) => (r.ok ? r.json() : { enabled: false }))
    .then((d: { enabled?: boolean; model?: string | null }) => useAIStatusStore.setState({ enabled: !!d.enabled, model: d.model ?? null }))
    .catch(() => useAIStatusStore.setState({ enabled: false, model: null }));
  return statusRequest;
}

/** null while checking, then whether the server has an API key. */
export function useAIStatus(): { enabled: boolean | null; model: string | null } {
  const s = useAIStatusStore();
  useEffect(() => {
    void loadStatus();
  }, []);
  return s;
}

// ── POST helper ────────────────────────────────────────────────────────────
export class AIRequestError extends Error {}

export async function postAI<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/ai/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new AIRequestError("Couldn't reach the AI assistant. Check your connection.");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new AIRequestError(data?.error ?? `The AI assistant returned an error (${res.status}).`);
  return data;
}

/**
 * Runs one AI request with loading state; errors become a toast.
 * `run` returns a promise of the parsed result, or throws.
 */
export function useAIAction<A extends unknown[], T>(run: (...args: A) => Promise<T>, onDone: (result: T, ...args: A) => void) {
  const [loading, setLoading] = useState(false);
  const go = useCallback(
    async (...args: A) => {
      setLoading(true);
      try {
        onDone(await run(...args), ...args);
      } catch (err) {
        toast.error("AI assistant", { description: err instanceof Error ? err.message : "Something went wrong." });
      } finally {
        setLoading(false);
      }
    },
    [run, onDone],
  );
  return [go, loading] as const;
}
