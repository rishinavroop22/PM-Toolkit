"use client";

import { useParams } from "next/navigation";
import { useCallback } from "react";
import { useProjects } from "@/lib/store/projects";
import type { Project } from "@/lib/types";

/** Current project from the /p/[id] route. The layout guarantees it exists before children render. */
export function useProject() {
  const { id } = useParams<{ id: string }>();
  const project = useProjects((s) => s.projects[id]) as Project;
  const mutateProject = useProjects((s) => s.mutateProject);
  const mutate = useCallback((recipe: (d: Project) => void) => mutateProject(id, recipe), [id, mutateProject]);
  return { project, mutate, id };
}
