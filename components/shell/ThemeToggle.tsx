"use client";

import { Moon, Sun } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useProjects } from "@/lib/store/projects";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";

export function ThemeToggle() {
  const theme = useProjects((s) => s.theme);
  const setTheme = useProjects((s) => s.setTheme);
  const next = theme === "dark" ? "light" : "dark";

  return (
    <Tooltip content={`Switch to ${next} theme`} side="bottom">
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Switch to ${next} theme`}
        onClick={() => setTheme(next)}
        className="relative overflow-hidden"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            initial={{ y: -10, opacity: 0, rotate: -30 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: 10, opacity: 0, rotate: 30 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="flex"
          >
            {theme === "dark" ? <Moon /> : <Sun />}
          </motion.span>
        </AnimatePresence>
      </Button>
    </Tooltip>
  );
}
