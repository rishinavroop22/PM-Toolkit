"use client";

import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useProjects } from "@/lib/store/projects";
import { useHydrated } from "@/lib/store/useHydrated";
import { CommandPalette } from "./CommandPalette";

export function Providers({ children }: { children: React.ReactNode }) {
  const theme = useProjects((s) => s.theme);
  const hydrated = useHydrated();

  useEffect(() => {
    void useProjects.persist?.rehydrate();
  }, []);

  useEffect(() => {
    // Wait for the stored theme; before that the pre-paint script owns the class.
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme, hydrated]);

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={250}>
        {children}
        {hydrated && <CommandPalette />}
        <Toaster
          theme={theme}
          position="bottom-right"
          toastOptions={{
            style: {
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              fontFamily: "var(--font-sans)",
            },
          }}
        />
      </TooltipProvider>
    </MotionConfig>
  );
}
