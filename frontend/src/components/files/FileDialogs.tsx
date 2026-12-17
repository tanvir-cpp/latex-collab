"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { useAction } from "@/lib/useAction";
import type { ProjectFile } from "@/types";

interface PathDialogProps {
  heading: string;
  submitLabel: string;
  initialPath: string;
  onSubmit: (path: string) => Promise<void>;
  onClose: () => void;
}

export function PathDialog({
  heading,
  submitLabel,
  initialPath,
  onSubmit,
  onClose,
}: PathDialogProps) {
  const [path, setPath] = useState(initialPath);
  const { error, isRunning, run } = useAction();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(() => onSubmit(path));
  }

  return (
    <Dialog title={heading} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <TextField
          label="Path"
          value={path}
          onChange={(event) => setPath(event.target.value)}
          hint="Use / for folders, for example chapters/intro.tex"
          spellCheck={false}
          autoFocus
          required
        />
        {error && <Notice>{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isRunning}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

interface DeleteFileDialogProps {
  file: ProjectFile;
  onDelete: () => Promise<void>;
  onClose: () => void;
}

export function DeleteFileDialog({
  file,
  onDelete,
  onClose,
}: DeleteFileDialogProps) {
  const { error, isRunning, run } = useAction();
  return (
    <Dialog title={`Delete ${file.path}?`} onClose={onClose}>
      <p className="text-sm text-muted">
        Its comments are deleted too. Saved versions keep a copy of the file.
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
          Delete file
        </Button>
      </div>
    </Dialog>
  );
}
