"use client";

import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/projects/StatusBadge";
import { useComments } from "@/components/comments/CommentsProvider";
import { useChat } from "@/components/chat/ChatProvider";
import { HistoryDialog } from "@/components/versions/HistoryDialog";
import { ShareDialog } from "@/components/sharing/ShareDialog";
import { Button } from "@/components/ui/Button";
import { useWorkspace } from "./WorkspaceProvider";

export function WorkspaceHeader() {
  const { project, panel, setPanel } = useWorkspace();
  const chat = useChat();
  const comments = useComments();
  const [isSharing, setIsSharing] = useState(false);
  const [isShowingHistory, setIsShowingHistory] = useState(false);
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface px-4">
      <Link href="/projects" className="text-sm text-muted hover:text-ink">
        Projects
      </Link>
      <span aria-hidden="true" className="text-line">
        /
      </span>
      <h1 className="min-w-0 truncate font-semibold">{project.title}</h1>
      <StatusBadge status={project.status} />
      <Button
        variant="secondary"
        size="sm"
        className="ml-auto"
        aria-expanded={panel === "ai"}
        onClick={() => setPanel(panel === "ai" ? null : "ai")}
      >
        AI
      </Button>
      <Button
        variant="secondary"
        size="sm"
        aria-expanded={panel === "comments"}
        onClick={() => setPanel(panel === "comments" ? null : "comments")}
      >
        Comments
        {comments.openCount > 0 && (
          <span
            aria-label={`${comments.openCount} open`}
            className="rounded-full bg-warning px-1.5 text-xs text-white"
          >
            {comments.openCount}
          </span>
        )}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        aria-expanded={chat.isOpen}
        onClick={() => chat.setOpen(!chat.isOpen)}
      >
        Chat
        {chat.unread > 0 && (
          <span
            aria-label={`${chat.unread} unread`}
            className="rounded-full bg-accent px-1.5 text-xs text-white"
          >
            {chat.unread}
          </span>
        )}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setIsShowingHistory(true)}
      >
        History
      </Button>
      <Button variant="secondary" size="sm" onClick={() => setIsSharing(true)}>
        Share
      </Button>
      {isShowingHistory && (
        <HistoryDialog onClose={() => setIsShowingHistory(false)} />
      )}
      {isSharing && <ShareDialog onClose={() => setIsSharing(false)} />}
    </header>
  );
}
