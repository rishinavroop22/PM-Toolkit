"use client";

import { useCallback, useEffect, useState } from "react";

/** Active tab kept in the URL hash (#cocomo) so links and reloads land on the same tab. */
export function useTabParam(tabs: string[]): [string, (t: string) => void] {
  const [tab, setTabState] = useState(tabs[0]);

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1);
      if (tabs.includes(h)) setTabState(h);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setTab = useCallback((t: string) => {
    setTabState(t);
    window.history.replaceState(null, "", `#${t}`);
  }, []);

  return [tab, setTab];
}
