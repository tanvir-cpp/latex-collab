"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";
import { useAction } from "@/lib/useAction";

interface SubmitDialogProps {
  onSubmit: () => Promise<void>;
  onClose: () => void;
}

export function SubmitDialog({ onSubmit, onClose }: SubmitDialogProps) {
  const { error, isRunning, run } = useAction();
  return (
    <Dialog title="Submit for review" onClose={onClose}>
      <p className="text-sm text-muted">
        This saves a version of every file and sends it to your reviewers. They
        will review exactly that version, even if you keep editing.
      </p>
      {error && <Notice>{error}</Notice>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={isRunning} onClick={() => void run(onSubmit)}>
          Submit for review
        </Button>
      </div>
    </Dialog>
  );
}

interface DecisionDialogProps {
  decision: "approved" | "changes_requested";
  onDecide: (note: string) => Promise<void>;
  onClose: () => void;
}

export function DecisionDialog({
  decision,
  onDecide,
  onClose,
}: DecisionDialogProps) {
  const [note, setNote] = useState("");
  const { error, isRunning, run } = useAction();
  const isApproval = decision === "approved";

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run(() => onDecide(note));
  }

  return (
    <Dialog
      title={isApproval ? "Approve this version" : "Request changes"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-note" className="text-sm font-medium">
            {isApproval ? "Note (optional)" : "What needs to change?"}
          </label>
          <textarea
            id="review-note"
            value={note}
            rows={4}
            maxLength={2000}
            onChange={(event) => setNote(event.target.value)}
            required={!isApproval}
            autoFocus
            className="resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm"
          />
        </div>
        {error && <Notice>{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isRunning}>
            {isApproval ? "Approve" : "Send feedback"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
