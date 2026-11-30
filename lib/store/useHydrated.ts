"use client";

import { useEffect, useState } from "react";
import { useProjects } from "./projects";

/**
 * True once the persisted store has been read from localStorage (avoids SSR mismatches).
 * On the server zustand's persist API is absent (no storage), so always start false.
 */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const api = useProjects.persist;
    if (!api) return;
    const unsub = api.onFinishHydration(() => setHydrated(true));
    if (api.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);
  return hydrated;
}
