"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import useSWR from "swr";
import type { Anchor } from "@/components/editor/anchors";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { api } from "@/lib/api";
import type { ReviewComment } from "@/types";

const REFRESH_MS = 8000;

export interface Thread {
  root: ReviewComment;
  replies: ReviewComment[];
}

interface CommentsState {
  threads: Thread[];
  openCount: number;
  error: unknown;
  refresh: () => Promise<unknown>;
  showThread: (thread: Thread) => void;
}

const CommentsContext = createContext<CommentsState | null>(null);

export function anchorOf({ anchorStart, anchorEnd }: ReviewComment) {
  return anchorStart && anchorEnd
    ? { start: anchorStart, end: anchorEnd }
    : null;
}

export function CommentsProvider({
  projectId,
  children,
}: {
  projectId: string;
  children: ReactNode;
}) {
  const { activeFile, bridges, openFile, setPanel } = useWorkspace();
  const { data, error, mutate } = useSWR(
    `/projects/${projectId}/comments`,
    api.get<ReviewComment[]>,
    { refreshInterval: REFRESH_MS },
  );
  const pendingReveal = useRef<{ fileId: string; anchor: Anchor }>(null);

  const threads = useMemo(() => groupIntoThreads(data ?? []), [data]);
  const activeBridge = activeFile ? bridges[activeFile.id] : undefined;
  const activeFileId = activeFile?.id;

  useEffect(() => {
    const highlights = threads
      .filter(({ root }) => root.fileId === activeFileId)
      .flatMap(({ root }) => {
        const anchor = anchorOf(root);
        return anchor
          ? [{ id: root.id, anchor, isResolved: root.resolved }]
          : [];
      });
    activeBridge?.highlight(highlights);
  }, [activeBridge, activeFileId, threads]);

  useEffect(() => {
    const pending = pendingReveal.current;
    const bridge = pending ? bridges[pending.fileId] : undefined;
    if (pending && bridge) {
      bridge.reveal(pending.anchor);
      pendingReveal.current = null;
    }
  }, [bridges]);

  const showThread = useCallback(
    ({ root }: Thread) => {
      const anchor = anchorOf(root);
      if (!anchor) {
        openFile(root.fileId);
        return;
      }
      if (activeFileId === root.fileId && bridges[root.fileId]) {
        bridges[root.fileId].reveal(anchor);
        return;
      }
      pendingReveal.current = { fileId: root.fileId, anchor };
      openFile(root.fileId);
      setPanel("comments");
    },
    [activeFileId, bridges, openFile, setPanel],
  );

  const value = useMemo(
    () => ({
      threads,
      openCount: threads.filter(({ root }) => !root.resolved).length,
      error,
      refresh: () => mutate(),
      showThread,
    }),
    [error, mutate, showThread, threads],
  );

  return <CommentsContext value={value}>{children}</CommentsContext>;
}

function groupIntoThreads(comments: ReviewComment[]): Thread[] {
  const replies = new Map<string, ReviewComment[]>();
  for (const comment of comments) {
    if (comment.parentId) {
      replies.set(comment.parentId, [
        ...(replies.get(comment.parentId) ?? []),
        comment,
      ]);
    }
  }
  return comments
    .filter((comment) => !comment.parentId)
    .map((root) => ({ root, replies: replies.get(root.id) ?? [] }));
}

export function useComments() {
  const state = use(CommentsContext);
  if (!state) {
    throw new Error("useComments needs a CommentsProvider");
  }
  return state;
}
