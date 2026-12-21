"use client";

import { ResetConnection } from "@hocuspocus/common";
import { HocuspocusProvider, WebSocketStatus } from "@hocuspocus/provider";
import { EditorView } from "codemirror";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Doc } from "yjs";
import { useAuth } from "@/components/auth/AuthProvider";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { COLLAB_URL, socketToken } from "@/lib/socket";
import type { CompileProblem } from "@/lib/latex/log-parser";
import type { EditorTarget } from "@/components/workspace/WorkspaceProvider";
import type { ProjectFile } from "@/types";
import { goToLine, showProblems } from "./editor-actions";
import { createBridge, type EditorBridge } from "./editor-bridge";
import { editorExtensions } from "./editor-setup";
import { PresenceList, type Collaborator } from "./PresenceList";
import { SaveStatus, type SaveState } from "./SaveStatus";
import { colorsFor } from "./user-colors";

interface LatexEditorProps {
  file: ProjectFile;
  canWrite: boolean;
  target: EditorTarget | undefined;
  problems: CompileProblem[];
  onAccessChange: () => void;
  onBridge: (bridge: EditorBridge | null) => void;
}

const PERMISSION_DENIED = "permission-denied";
const RETRY_DELAY = 3000;

type EditorPhase = "loading" | "ready" | "refused";

export function LatexEditor({
  file,
  canWrite,
  target,
  problems,
  onAccessChange,
  onBridge,
}: LatexEditorProps) {
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<EditorView>();
  const [phase, setPhase] = useState<EditorPhase>("loading");
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const userId = user?.id;
  const userName = user?.name;
  const { id: fileId, path } = file;
  const [isConnected, setIsConnected] = useState<boolean>();
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const handleAccessChange = useEffectEvent(onAccessChange);
  const handleBridge = useEffectEvent(onBridge);

  useEffect(() => {
    if (!userId || !userName) {
      return;
    }
    const document = new Doc();
    const text = document.getText("content");
    let editor: EditorView | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const provider = new HocuspocusProvider({
      url: COLLAB_URL,
      name: fileId,
      document,
      token: socketToken,
      onSynced: () => {
        editor ??= new EditorView({
          doc: text.toString(),
          extensions: editorExtensions({
            text,
            awareness: provider.awareness,
            canWrite,
            label: path,
          }),
          parent: containerRef.current ?? undefined,
        });
        handleBridge(createBridge(editor, document, text));
        setView(editor);
        setPhase("ready");
      },
      onAuthenticationFailed: ({ reason }) => {
        if (reason === PERMISSION_DENIED) {
          setPhase("refused");
          handleAccessChange();
        } else {
          retry = setTimeout(() => void provider.authenticate(), RETRY_DELAY);
        }
      },
      onClose: ({ event }) => {
        if (event.reason === ResetConnection.reason) {
          handleAccessChange();
          void provider.authenticate();
        }
      },
      onStatus: ({ status }) => {
        if (status !== WebSocketStatus.Connecting) {
          setIsConnected(status === WebSocketStatus.Connected);
        }
      },
      onUnsyncedChanges: ({ number }) => setHasUnsaved(number > 0),
      onAwarenessChange: ({ states }) =>
        setCollaborators(readCollaborators(states)),
    });
    provider.setAwarenessField("user", {
      id: userId,
      name: userName,
      ...colorsFor(userId),
    });

    return () => {
      clearTimeout(retry);
      handleBridge(null);
      editor?.destroy();
      provider.destroy();
      document.destroy();
    };
  }, [canWrite, fileId, path, userId, userName]);

  useEffect(() => {
    if (view && target) {
      goToLine(view, target.line);
    }
  }, [target, view]);

  useEffect(() => {
    if (view) {
      showProblems(view, problems);
    }
  }, [problems, view]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-line px-3">
        <span className="min-w-0 truncate font-mono text-xs text-muted">
          {path}
        </span>
        {canWrite ? (
          <SaveStatus state={saveState(isConnected, hasUnsaved)} />
        ) : (
          <span className="text-xs text-muted">Read only</span>
        )}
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

function saveState(
  isConnected: boolean | undefined,
  hasUnsaved: boolean,
): SaveState {
  if (isConnected === undefined) {
    return "connecting";
  }
  if (!isConnected) {
    return "offline";
  }
  return hasUnsaved ? "saving" : "saved";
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
