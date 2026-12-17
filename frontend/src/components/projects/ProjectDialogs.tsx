"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { errorMessage } from "@/lib/api";
import type { Project } from "@/types";

interface TitleDialogProps {
  heading: string;
  submitLabel: string;
  initialTitle?: string;
  onSubmit: (title: string) => Promise<void>;
  onClose: () => void;
}

export function TitleDialog({
  heading,
  submitLabel,
  initialTitle = "",
  onSubmit,
  onClose,
}: TitleDialogProps) {
  const [title, setTitle] = useState(initialTitle);
  const { error, isRunning, run } = useAction();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(() => onSubmit(title));
  }

  return (
    <Dialog title={heading} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          autoFocus
          required
        />
        {error && <Notice>{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isRunning || !title.trim()}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

interface DeleteProjectDialogProps {
  project: Project;
  onDelete: () => Promise<void>;
  onClose: () => void;
}

export function DeleteProjectDialog({
  project,
  onDelete,
  onClose,
}: DeleteProjectDialogProps) {
  const { error, isRunning, run } = useAction();

  return (
    <Dialog title={`Delete “${project.title}”?`} onClose={onClose}>
      <p className="text-sm text-muted">
        This deletes its files, versions, comments and chat for everyone. It
        cannot be undone.
      </p>
      {error && <Notice>{error}</Notice>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          disabled={isRunning}
          onClick={() => void run(onDelete)}
        >
          Delete project
        </Button>
      </div>
    </Dialog>
  );
}

function useAction() {
  const [error, setError] = useState<string>();
  const [isRunning, setIsRunning] = useState(false);

  async function run(action: () => Promise<void>) {
    setError(undefined);
    setIsRunning(true);
    try {
      await action();
    } catch (failure) {
      setError(errorMessage(failure));
      setIsRunning(false);
    }
  }

  return { error, isRunning, run };
}
