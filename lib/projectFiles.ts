"use client";

// JSON import/export of a single project (SPEC §5.7). Browser-only helpers around the store.
import { useProjects } from "./store/projects";
import type { ID } from "./types";

export const PROJECT_FILE_EXT = ".pmtk.json";

export function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "project";
}

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Downloads the project as `<name>.pmtk.json`. Returns false if it doesn't exist. */
export function exportProjectFile(id: ID): boolean {
  const s = useProjects.getState();
  const p = s.projects[id];
  const text = s.exportProject(id);
  if (!p || !text) return false;
  downloadText(`${slug(p.name)}${PROJECT_FILE_EXT}`, text);
  return true;
}

export type ImportOutcome = { ok: true; id: ID } | { ok: false; error: string };

/** Validates and imports a project file (as a new project). */
export async function importProjectFile(file: File): Promise<ImportOutcome> {
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: "That file isn't valid JSON." };
  }
  return useProjects.getState().importProject(json);
}

/** Opens the browser's file picker for a project file. */
export function pickProjectFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}
