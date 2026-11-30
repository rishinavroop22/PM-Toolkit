"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Baseline, ID, Project } from "../types";
import { createEmptyProject, type NewProjectInput } from "../defaults";
import { createQuickBite } from "../sample/quickbite";
import { projectFileSchema } from "../schemas";
import { newId, nowISO } from "../utils";
import { baselineAverages } from "../calc/metrics";
import { round } from "../calc/util";

export type Theme = "dark" | "light";

interface ProjectsState {
  projects: Record<ID, Project>;
  order: ID[]; // most recently updated first
  baselines: Baseline[];
  theme: Theme;
  lastSavedAt: string | null;

  createProject: (input: NewProjectInput) => ID;
  updateProject: (id: ID, updater: (p: Project) => Project) => void;
  /** Edit a deep copy in place: mutateProject(id, (d) => { d.estimation.fp.fpPerPM = 7 }). */
  mutateProject: (id: ID, recipe: (draft: Project) => void) => void;
  patchProject: (id: ID, patch: Partial<Project>) => void;
  deleteProject: (id: ID) => void;
  duplicateProject: (id: ID) => ID | null;
  loadSample: () => ID;
  importProject: (json: unknown) => { ok: true; id: ID } | { ok: false; error: string };
  exportProject: (id: ID) => string | null;

  addBaseline: (b: Omit<Baseline, "id">) => void;
  removeBaseline: (id: ID) => void;

  setTheme: (t: Theme) => void;
}

function touch(state: ProjectsState, project: Project): Partial<ProjectsState> {
  const at = nowISO();
  return {
    projects: { ...state.projects, [project.id]: { ...project, updatedAt: at } },
    order: [project.id, ...state.order.filter((x) => x !== project.id)],
    lastSavedAt: at,
  };
}

export const useProjects = create<ProjectsState>()(
  persist(
    (set, get) => ({
      projects: {},
      order: [],
      baselines: [],
      theme: "dark",
      lastSavedAt: null,

      createProject: (input) => {
        const p = createEmptyProject(input);
        // Close the loop: new estimates start from the baseline productivity averages.
        const avg = baselineAverages(get().baselines);
        if (Number.isFinite(avg.locPerPM) && avg.locPerPM > 0) p.estimation.loc.locPerPM = round(avg.locPerPM, 0);
        if (Number.isFinite(avg.fpPerPM) && avg.fpPerPM > 0) p.estimation.fp.fpPerPM = round(avg.fpPerPM, 2);
        set((s) => touch(s, p));
        return p.id;
      },

      updateProject: (id, updater) => {
        const current = get().projects[id];
        if (!current) return;
        set((s) => touch(s, updater(current)));
      },

      mutateProject: (id, recipe) => {
        const current = get().projects[id];
        if (!current) return;
        const draft = structuredClone(current);
        recipe(draft);
        set((s) => touch(s, draft));
      },

      patchProject: (id, patch) => get().updateProject(id, (p) => ({ ...p, ...patch })),

      deleteProject: (id) =>
        set((s) => {
          const projects = { ...s.projects };
          delete projects[id];
          return { projects, order: s.order.filter((x) => x !== id), lastSavedAt: nowISO() };
        }),

      duplicateProject: (id) => {
        const src = get().projects[id];
        if (!src) return null;
        const copy: Project = structuredClone(src);
        copy.id = newId("p_");
        copy.name = `${src.name} (copy)`;
        copy.createdAt = nowISO();
        set((s) => touch(s, copy));
        return copy.id;
      },

      loadSample: () => {
        const p = createQuickBite();
        set((s) => touch(s, p));
        return p.id;
      },

      importProject: (json) => {
        const parsed = projectFileSchema.safeParse(json);
        if (!parsed.success) {
          const issue = parsed.error.issues[0];
          const where = issue?.path.length ? ` at "${issue.path.join(".")}"` : "";
          return { ok: false, error: `Not a valid PM Toolkit project${where}: ${issue?.message ?? "unknown error"}` };
        }
        const data = "project" in parsed.data ? parsed.data.project : parsed.data;
        const project = structuredClone(data) as Project;
        if (get().projects[project.id]) project.id = newId("p_"); // never overwrite silently
        set((s) => touch(s, project));
        return { ok: true, id: project.id };
      },

      exportProject: (id) => {
        const p = get().projects[id];
        if (!p) return null;
        return JSON.stringify({ format: "pm-toolkit-project", version: 1, project: p }, null, 2);
      },

      addBaseline: (b) =>
        set((s) => ({ baselines: [...s.baselines, { ...b, id: newId("b_") }], lastSavedAt: nowISO() })),
      removeBaseline: (id) =>
        set((s) => ({ baselines: s.baselines.filter((b) => b.id !== id), lastSavedAt: nowISO() })),

      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "pm-toolkit",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ projects: s.projects, order: s.order, baselines: s.baselines, theme: s.theme }),
    },
  ),
);

/** Ordered list of projects (most recently updated first). */
export function selectProjectList(s: ProjectsState): Project[] {
  return s.order.map((id) => s.projects[id]).filter(Boolean);
}
