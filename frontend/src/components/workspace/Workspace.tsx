"use client";

import Link from "next/link";
import useSWR from "swr";
import { LatexEditor } from "@/components/editor/LatexEditor";
import { AssetPreview } from "@/components/files/AssetPreview";
import { FileSidebar } from "@/components/files/FileSidebar";
import { buttonClass } from "@/components/ui/Button";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { Project } from "@/types";
import { useWorkspace, WorkspaceProvider } from "./WorkspaceProvider";
import { WorkspaceHeader } from "./WorkspaceHeader";

export function Workspace({ projectId }: { projectId: string }) {
  const {
    data: project,
    error,
    mutate,
  } = useSWR(`/projects/${projectId}`, api.get<Project>);

  if (error && (!project || hasLostAccess(error))) {
    return (
      <div className="mx-auto mt-16 flex max-w-md flex-col items-start gap-4 px-4">
        <Notice>{errorMessage(error)}</Notice>
        <Link href="/projects" className={buttonClass("secondary")}>
          Back to projects
        </Link>
      </div>
    );
  }
  if (!project) {
    return <Loading label="Opening project" />;
  }

  return (
    <WorkspaceProvider project={project} refreshProject={() => mutate()}>
      <div className="flex h-dvh flex-col">
        <WorkspaceHeader />
        <div className="flex min-h-0 flex-1">
          <aside className="w-56 shrink-0 border-r border-line bg-surface">
            <FileSidebar />
          </aside>
          <main className="min-w-0 flex-1 bg-surface">
            <ActiveFile />
          </main>
        </div>
      </div>
    </WorkspaceProvider>
  );
}

function hasLostAccess(error: unknown) {
  return error instanceof ApiError && [403, 404].includes(error.status);
}

function ActiveFile() {
  const { activeFile, canWrite, refreshProject, refreshFiles } = useWorkspace();
  if (!activeFile) {
    return null;
  }
  if (activeFile.kind === "asset") {
    return <AssetPreview file={activeFile} />;
  }
  return (
    <LatexEditor
      key={`${activeFile.id}-${canWrite}`}
      file={activeFile}
      canWrite={canWrite}
      onAccessChange={() => {
        void refreshProject();
        void refreshFiles();
      }}
    />
  );
}
