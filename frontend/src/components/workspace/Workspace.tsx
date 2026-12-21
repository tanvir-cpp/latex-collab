"use client";

import Link from "next/link";
import { useMemo } from "react";
import useSWR from "swr";
import { AiPanel } from "@/components/ai/AiPanel";
import { CommentsPanel } from "@/components/comments/CommentsPanel";
import { CommentsProvider } from "@/components/comments/CommentsProvider";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { ChatProvider } from "@/components/chat/ChatProvider";
import {
  CompilerProvider,
  useCompiler,
} from "@/components/compiler/CompilerProvider";
import { ReviewBar } from "@/components/review/ReviewBar";
import { PdfPane } from "@/components/compiler/PdfPane";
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
  } = useSWR(`/projects/${projectId}`, api.get<Project>, {
    refreshInterval: 10_000,
  });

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
      <CompilerProvider bundlePath={`/projects/${project.id}/compile-bundle`}>
        <ChatProvider projectId={project.id}>
          <CommentsProvider projectId={project.id}>
            <div className="flex h-dvh flex-col">
              <WorkspaceHeader />
              <ReviewBar />
              <div className="flex min-h-0 flex-1">
                <aside className="w-56 shrink-0 border-r border-line bg-surface">
                  <FileSidebar />
                </aside>
                <main className="min-w-0 flex-1 bg-surface">
                  <ActiveFile />
                </main>
                <aside className="min-w-0 flex-1 border-l border-line">
                  <PdfPane />
                </aside>
                <SidePanel />
              </div>
            </div>
          </CommentsProvider>
        </ChatProvider>
      </CompilerProvider>
    </WorkspaceProvider>
  );
}

function SidePanel() {
  const { panel } = useWorkspace();
  if (!panel) {
    return null;
  }
  return (
    <aside className="w-80 shrink-0 border-l border-line">
      {panel === "chat" && <ChatPanel />}
      {panel === "comments" && <CommentsPanel />}
      {panel === "ai" && <AiPanel />}
    </aside>
  );
}

function hasLostAccess(error: unknown) {
  return error instanceof ApiError && [403, 404].includes(error.status);
}

function ActiveFile() {
  const {
    activeFile,
    canWrite,
    target,
    registerEditor,
    refreshProject,
    refreshFiles,
  } = useWorkspace();
  const { result } = useCompiler();
  const path = activeFile?.path;
  const problems = useMemo(
    () => result?.problems.filter((problem) => problem.file === path) ?? [],
    [path, result],
  );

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
      target={target?.fileId === activeFile.id ? target : undefined}
      problems={problems}
      onBridge={(bridge) => registerEditor(activeFile.id, bridge)}
      onAccessChange={() => {
        void refreshProject();
        void refreshFiles();
      }}
    />
  );
}
