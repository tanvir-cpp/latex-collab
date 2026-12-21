"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useAction } from "@/lib/useAction";
import type { Version } from "@/types";
import { VersionPreview } from "./VersionPreview";

export function HistoryDialog({ onClose }: { onClose: () => void }) {
  const { project, canWrite, refreshFiles, refreshProject } = useWorkspace();
  const base = `/projects/${project.id}/versions`;
  const { data, error, mutate } = useSWR(base, api.get<Version[]>);
  const [previewId, setPreviewId] = useState<string>();
  const [restoring, setRestoring] = useState<Version>();
  const { error: actionError, isRunning, run } = useAction();

  async function restore(version: Version) {
    await api.post(`${base}/${version.id}/restore`);
    await Promise.all([mutate(), refreshFiles(), refreshProject()]);
    setRestoring(undefined);
    onClose();
  }

  return (
    <Dialog title="Version history" onClose={onClose}>
      {canWrite && <SaveVersionForm base={base} onSaved={() => mutate()} />}
      {error && <Notice>{errorMessage(error)}</Notice>}
      {actionError && <Notice>{actionError}</Notice>}
      {!data && !error && <Loading label="Loading versions" />}
      {data?.length === 0 && (
        <p className="text-sm text-muted">
          No versions yet. Save one before a big change, so you can come back to
          it.
        </p>
      )}
      {data && data.length > 0 && (
        <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-md border border-line">
          {data.map((version) => (
            <li key={version.id}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate text-sm font-medium">{version.name}</p>
                  <p className="truncate text-xs text-muted">
                    {version.authorName ?? "Former member"} ·{" "}
                    {formatDate(version.createdAt)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-expanded={previewId === version.id}
                  onClick={() =>
                    setPreviewId(
                      previewId === version.id ? undefined : version.id,
                    )
                  }
                >
                  {previewId === version.id ? "Hide" : "Preview"}
                </Button>
                {canWrite && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setRestoring(version)}
                  >
                    Restore
                  </Button>
                )}
              </div>
              {previewId === version.id && (
                <VersionPreview base={base} versionId={version.id} />
              )}
            </li>
          ))}
        </ul>
      )}

      {restoring && (
        <div className="flex flex-col gap-3 rounded-md bg-warning-soft p-3 text-sm">
          <p>
            Restore “{restoring.name}”? Everyone’s files go back to that
            version, even while they are editing. A copy of the current state is
            saved first, so you can undo this.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRestoring(undefined)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isRunning}
              onClick={() => void run(() => restore(restoring))}
            >
              Restore this version
            </Button>
          </div>
        </div>
      )}
      <div className="flex justify-end">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}

function SaveVersionForm({
  base,
  onSaved,
}: {
  base: string;
  onSaved: () => Promise<unknown>;
}) {
  const [name, setName] = useState("");
  const { error, isRunning, run } = useAction();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await api.post(base, { name });
      setName("");
      await onSaved();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <TextField
            label="Save the current state as a version"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="For example: Draft before supervisor meeting"
            maxLength={100}
          />
        </div>
        <Button type="submit" disabled={isRunning || !name.trim()}>
          Save version
        </Button>
      </div>
      {error && <Notice>{error}</Notice>}
    </form>
  );
}
