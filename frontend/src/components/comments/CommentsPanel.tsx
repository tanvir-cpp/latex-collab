"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useAction } from "@/lib/useAction";
import type { ReviewComment } from "@/types";
import { anchorOf, useComments, type Thread } from "./CommentsProvider";

type Scope = "file" | "all";

export function CommentsPanel() {
  const { project, activeFile, bridges, setPanel } = useWorkspace();
  const { threads, error } = useComments();
  const [scope, setScope] = useState<Scope>("file");
  const [showResolved, setShowResolved] = useState(false);
  const bridge = activeFile ? bridges[activeFile.id] : undefined;

  const visible = threads.filter(
    ({ root }) =>
      (scope === "all" || root.fileId === activeFile?.id) &&
      (showResolved || !root.resolved),
  );

  return (
    <section aria-label="Comments" className="flex h-full flex-col bg-surface">
      <header className="flex h-10 shrink-0 items-center justify-between border-b border-line pr-1 pl-3">
        <h2 className="text-sm font-semibold">Comments</h2>
        <button
          type="button"
          aria-label="Close comments"
          onClick={() => setPanel(null)}
          className="flex size-7 items-center justify-center rounded text-muted hover:bg-canvas hover:text-ink"
        >
          <CloseIcon />
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-3 py-2 text-xs">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={scope === "all"}
            onChange={(event) =>
              setScope(event.target.checked ? "all" : "file")
            }
          />
          All files
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={showResolved}
            onChange={(event) => setShowResolved(event.target.checked)}
          />
          Show resolved
        </label>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {error !== undefined && <Notice>{errorMessage(error)}</Notice>}
        {visible.length === 0 && (
          <p className="my-auto text-center text-sm text-muted">
            {scope === "file"
              ? "No comments on this file."
              : "No comments yet."}
          </p>
        )}
        {visible.map((thread) => (
          <ThreadCard
            key={thread.root.id}
            thread={thread}
            bridgeReady={!!bridge}
          />
        ))}
      </div>

      {project.role !== "viewer" && activeFile?.kind === "text" && (
        <NewComment fileId={activeFile.id} projectId={project.id} />
      )}
    </section>
  );
}

function NewComment({
  fileId,
  projectId,
}: {
  fileId: string;
  projectId: string;
}) {
  const { bridges } = useWorkspace();
  const { refresh } = useComments();
  const bridge = bridges[fileId];
  const [body, setBody] = useState("");
  const [selection, setSelection] = useState<ReturnType<
    NonNullable<typeof bridge>["readSelection"]
  > | null>(null);
  const [notice, setNotice] = useState<string>();
  const { error, isRunning, run } = useAction();

  function attachSelection() {
    const found = bridge?.readSelection() ?? null;
    setSelection(found);
    setNotice(found ? undefined : "Select some text in the editor first.");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await api.post(`/projects/${projectId}/comments`, {
        fileId,
        body,
        quote: selection?.quote,
        anchorStart: selection?.anchor.start,
        anchorEnd: selection?.anchor.end,
      });
      setBody("");
      setSelection(null);
      await refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 border-t border-line p-3"
    >
      {selection ? (
        <blockquote className="flex items-start gap-2 border-l-2 border-warning bg-warning-soft px-2 py-1 text-xs">
          <span className="line-clamp-3 flex-1 break-words">
            {selection.quote}
          </span>
          <button
            type="button"
            aria-label="Remove selected text"
            onClick={() => setSelection(null)}
            className="text-muted hover:text-ink"
          >
            <CloseIcon />
          </button>
        </blockquote>
      ) : (
        <Button variant="secondary" size="sm" onClick={attachSelection}>
          Attach selected text
        </Button>
      )}
      {notice && <Notice tone="info">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}
      <label htmlFor="new-comment" className="sr-only">
        New comment
      </label>
      <textarea
        id="new-comment"
        value={body}
        rows={3}
        maxLength={2000}
        placeholder="Write a comment"
        onChange={(event) => setBody(event.target.value)}
        className="resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm"
      />
      <Button type="submit" size="sm" disabled={isRunning || !body.trim()}>
        Add comment
      </Button>
    </form>
  );
}

function ThreadCard({
  thread,
  bridgeReady,
}: {
  thread: Thread;
  bridgeReady: boolean;
}) {
  const { user } = useAuth();
  const { project, activeFile, bridges } = useWorkspace();
  const { refresh, showThread } = useComments();
  const { root, replies } = thread;
  const [reply, setReply] = useState("");
  const { error, isRunning, run } = useAction();
  const base = `/projects/${project.id}/comments`;
  const canComment = project.role !== "viewer";
  const anchor = anchorOf(root);
  const isLost =
    anchor !== null &&
    bridgeReady &&
    activeFile?.id === root.fileId &&
    !bridges[root.fileId].locate(anchor);

  function handleReply(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await api.post(base, {
        fileId: root.fileId,
        body: reply,
        parentId: root.id,
      });
      setReply("");
      await refresh();
    });
  }

  return (
    <article
      className={`flex flex-col gap-2 rounded-lg border p-3 ${root.resolved ? "border-line bg-canvas" : "border-warning/40 bg-surface"}`}
    >
      <button
        type="button"
        onClick={() => showThread(thread)}
        className="text-left text-xs text-accent underline"
      >
        {root.filePath}
        {anchor ? "" : " (whole file)"}
      </button>
      {root.quote && (
        <blockquote className="border-l-2 border-line pl-2 text-xs text-muted">
          <span className="line-clamp-3 break-words">{root.quote}</span>
          {isLost && (
            <span className="mt-1 block font-medium text-warning">
              This text was deleted or rewritten.
            </span>
          )}
        </blockquote>
      )}
      <CommentText comment={root} />
      {replies.map((item) => (
        <div key={item.id} className="border-t border-line pt-2">
          <CommentText comment={item} />
        </div>
      ))}
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-wrap items-center gap-2">
        {canComment && (
          <Button
            variant="ghost"
            size="sm"
            disabled={isRunning}
            onClick={() =>
              void run(async () => {
                await api.patch(`${base}/${root.id}`, {
                  resolved: !root.resolved,
                });
                await refresh();
              })
            }
          >
            {root.resolved ? "Reopen" : "Resolve"}
          </Button>
        )}
        {(root.authorId === user?.id || project.role === "owner") && (
          <Button
            variant="ghost"
            size="sm"
            disabled={isRunning}
            onClick={() =>
              void run(async () => {
                await api.delete(`${base}/${root.id}`);
                await refresh();
              })
            }
          >
            Delete
          </Button>
        )}
      </div>
      {canComment && (
        <form onSubmit={handleReply} className="flex gap-2">
          <label htmlFor={`reply-${root.id}`} className="sr-only">
            Reply
          </label>
          <input
            id={`reply-${root.id}`}
            value={reply}
            maxLength={2000}
            placeholder="Reply"
            onChange={(event) => setReply(event.target.value)}
            className="h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 text-sm"
          />
          <Button type="submit" size="sm" disabled={isRunning || !reply.trim()}>
            Reply
          </Button>
        </form>
      )}
    </article>
  );
}

function CommentText({ comment }: { comment: ReviewComment }) {
  return (
    <div>
      <p className="text-xs text-muted">
        {comment.authorName} · {formatDate(comment.createdAt)}
      </p>
      <p className="text-sm break-words whitespace-pre-wrap">{comment.body}</p>
    </div>
  );
}
