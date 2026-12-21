"use client";

import {
  createContext,
  use,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import useSWR from "swr";
import type { EditorBridge } from "@/components/editor/editor-bridge";
import { api } from "@/lib/api";
import type { Project, ProjectFile } from "@/types";

export interface EditorTarget {
  fileId: string;
  line: number;
}

export type SidePanel = "chat" | "comments" | "ai";

interface WorkspaceState {
  project: Project;
  files: ProjectFile[];
  activeFile: ProjectFile | undefined;
  canWrite: boolean;
  target: EditorTarget | undefined;
  panel: SidePanel | null;
  setPanel: (panel: SidePanel | null) => void;
  bridges: Record<string, EditorBridge>;
  registerEditor: (fileId: string, bridge: EditorBridge | null) => void;
  openFile: (id: string) => void;
  openLine: (path: string, line: number | null) => void;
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
  const [target, setTarget] = useState<EditorTarget>();
  const [panel, setPanel] = useState<SidePanel | null>(null);
  const [bridges, setBridges] = useState<Record<string, EditorBridge>>({});

  const registerEditor = useCallback(
    (fileId: string, bridge: EditorBridge | null) =>
      setBridges((current) => {
        const next = { ...current };
        if (bridge) {
          next[fileId] = bridge;
        } else {
          delete next[fileId];
        }
        return next;
      }),
    [],
  );

  const value = useMemo(() => {
    const files = data ?? [];
    return {
      project,
      files,
      activeFile:
        files.find((file) => file.id === activeId) ??
        files.find((file) => file.path === project.mainFile),
      canWrite: project.role === "owner" || project.role === "editor",
      target,
      panel,
      setPanel,
      bridges,
      registerEditor,
      openFile: (id: string) => {
        setActiveId(id);
        setTarget(undefined);
      },
      openLine: (path: string, line: number | null) => {
        const file = files.find((candidate) => candidate.path === path);
        if (file) {
          setActiveId(file.id);
          setTarget({ fileId: file.id, line: line ?? 1 });
        }
      },
      refreshProject,
      refreshFiles: () => mutate(),
    };
  }, [
    activeId,
    bridges,
    data,
    mutate,
    panel,
    project,
    refreshProject,
    registerEditor,
    target,
  ]);

  return <WorkspaceContext value={value}>{children}</WorkspaceContext>;
}

export function useWorkspace() {
  const state = use(WorkspaceContext);
  if (!state) {
    throw new Error("useWorkspace needs a WorkspaceProvider");
  }
  return state;
}
