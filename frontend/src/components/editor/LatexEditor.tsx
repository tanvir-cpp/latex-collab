"use client";

import { HocuspocusProvider } from "@hocuspocus/provider";
import { EditorView } from "codemirror";
import { useEffect, useRef, useState } from "react";
import { Doc } from "yjs";
import { useAuth } from "@/components/auth/AuthProvider";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { COLLAB_URL, socketToken } from "@/lib/socket";
import type { ProjectFile } from "@/types";
import { editorExtensions } from "./editor-setup";
import { PresenceList, type Collaborator } from "./PresenceList";
import { colorsFor } from "./user-colors";

interface LatexEditorProps {
  file: ProjectFile;
  canWrite: boolean;
}

type EditorPhase = "loading" | "ready" | "refused";

export function LatexEditor({ file, canWrite }: LatexEditorProps) {
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<EditorPhase>("loading");
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const userId = user?.id;
  const userName = user?.name;
  const { id: fileId, path } = file;

  useEffect(() => {
    if (!userId || !userName) {
      return;
    }
    const document = new Doc();
    const text = document.getText("content");
    let view: EditorView | undefined;

    const provider = new HocuspocusProvider({
      url: COLLAB_URL,
      name: fileId,
      document,
      token: socketToken,
      onSynced: () => {
        view ??= new EditorView({
          doc: text.toString(),
          extensions: editorExtensions({
            text,
            awareness: provider.awareness,
            canWrite,
            label: path,
          }),
          parent: containerRef.current ?? undefined,
        });
        setPhase("ready");
      },
      onAuthenticationFailed: () => setPhase("refused"),
      onAwarenessChange: ({ states }) =>
        setCollaborators(readCollaborators(states)),
    });
    provider.setAwarenessField("user", {
      id: userId,
      name: userName,
      ...colorsFor(userId),
    });

    return () => {
      view?.destroy();
      provider.destroy();
      document.destroy();
    };
  }, [canWrite, fileId, path, userId, userName]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-line px-3">
        <span className="min-w-0 truncate font-mono text-xs text-muted">
          {path}
        </span>
        {!canWrite && <span className="text-xs text-muted">Read only</span>}
        <div className="ml-auto">
          <PresenceList collaborators={collaborators} />
        </div>
      </div>
      {phase === "loading" && <Loading label="Opening file" />}
      {phase === "refused" && (
        <div className="p-4">
          <Notice>
            You can no longer open this file. It may have been deleted, or your
            access has changed.
          </Notice>
        </div>
      )}
      <div
        ref={containerRef}
        hidden={phase !== "ready"}
        className="min-h-0 flex-1"
      />
    </div>
  );
}

function readCollaborators(
  states: { clientId: number; user?: Collaborator }[],
) {
  const people = new Map<string, Collaborator>();
  for (const { user } of states) {
    if (user) {
      people.set(user.id, user);
    }
  }
  return [...people.values()];
}
