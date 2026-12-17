"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";
import useSWR from "swr";
import { api } from "@/lib/api";
import type { Project, ProjectFile } from "@/types";

interface WorkspaceState {
  project: Project;
  files: ProjectFile[];
  activeFile: ProjectFile | undefined;
  canWrite: boolean;
  openFile: (id: string) => void;
  refreshProject: () => Promise<unknown>;
  refreshFiles: () => Promise<unknown>;
}

const WorkspaceContext = createContext<WorkspaceState | null>(null);

interface WorkspaceProviderProps {
  project: Project;
  refreshProject: () => Promise<unknown>;
  children: ReactNode;
}

export function WorkspaceProvider({
  project,
  refreshProject,
  children,
}: WorkspaceProviderProps) {
  const { data, mutate } = useSWR(
    `/projects/${project.id}/files`,
    api.get<ProjectFile[]>,
  );
  const [activeId, setActiveId] = useState<string>();

  const value = useMemo(() => {
    const files = data ?? [];
    return {
      project,
      files,
      activeFile:
        files.find((file) => file.id === activeId) ??
        files.find((file) => file.path === project.mainFile),
      canWrite: project.role === "owner" || project.role === "editor",
      openFile: setActiveId,
      refreshProject,
      refreshFiles: () => mutate(),
    };
  }, [activeId, data, mutate, project, refreshProject]);

  return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
}

export function useWorkspace() {
  const state = use(WorkspaceContext);
  if (!state) {
    throw new Error("useWorkspace needs a WorkspaceProvider");
  }
  return state;
}
