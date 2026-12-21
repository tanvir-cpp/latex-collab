"use client";

import { useEffect, useState, type ReactNode } from "react";
import useSWR from "swr";
import { useCompiler } from "@/components/compiler/CompilerProvider";
import { Button } from "@/components/ui/Button";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { api } from "@/lib/api";
import type { Review } from "@/types";
import { DecisionDialog, SubmitDialog } from "./ReviewDialogs";

type OpenDialog = "submit" | "approved" | "changes_requested";

const REFRESH_MS = 10_000;

export function ReviewBar() {
  const { project, canWrite, refreshProject } = useWorkspace();
  const { compile } = useCompiler();
  const base = `/projects/${project.id}/reviews`;
  const { data: reviews, mutate } = useSWR(base, api.get<Review[]>, {
    refreshInterval: REFRESH_MS,
  });
  const [dialog, setDialog] = useState<OpenDialog>();
  const latest = reviews?.[0];
  const isReviewer = project.role === "reviewer";
  const { status } = project;

  useEffect(() => {
    void mutate();
  }, [mutate, status]);

  async function finish() {
    await Promise.all([refreshProject(), mutate()]);
    setDialog(undefined);
  }

  async function submit() {
    await api.post(base);
    await finish();
  }

  async function decide(decision: string, note: string) {
    await api.post(`${base}/decision`, { decision, note });
    await finish();
  }

  const pending = status === "submitted" ? latest : undefined;
  const compileSubmitted = pending && (
    <Button
      variant="secondary"
      size="sm"
      onClick={() =>
        void compile({
          id: pending.versionId,
          label: `“${pending.versionName}”`,
        })
      }
    >
      Compile submitted version
    </Button>
  );

  let bar: ReactNode = null;
  if (status === "draft" && canWrite) {
    bar = (
      <Bar
        tone="neutral"
        text="Ready for feedback? Send this to your reviewers."
      >
        <Button size="sm" onClick={() => setDialog("submit")}>
          Submit for review
        </Button>
      </Bar>
    );
  } else if (status === "changes_requested") {
    bar = (
      <Bar
        tone="warning"
        text={`${latest?.reviewerName ?? "A reviewer"} asked for changes`}
        detail={latest?.note}
      >
        {canWrite && (
          <Button size="sm" onClick={() => setDialog("submit")}>
            Submit again
          </Button>
        )}
      </Bar>
    );
  } else if (status === "submitted") {
    bar = (
      <Bar
        tone="info"
        text={
          isReviewer
            ? `${latest?.submittedByName ?? "A teammate"} submitted this for your review`
            : "Waiting for a reviewer"
        }
      >
        {isReviewer && compileSubmitted}
        {isReviewer && (
          <>
            <Button size="sm" onClick={() => setDialog("approved")}>
              Approve
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDialog("changes_requested")}
            >
              Request changes
            </Button>
          </>
        )}
      </Bar>
    );
  } else if (status === "approved") {
    bar = (
      <Bar
        tone="success"
        text={`Approved by ${latest?.reviewerName ?? "a reviewer"}. Editing the project makes it a draft again.`}
        detail={latest?.note}
      />
    );
  }

  return (
    <>
      {bar}
      {dialog === "submit" && (
        <SubmitDialog onSubmit={submit} onClose={() => setDialog(undefined)} />
      )}
      {(dialog === "approved" || dialog === "changes_requested") && (
        <DecisionDialog
          decision={dialog}
          onDecide={(note) => decide(dialog, note)}
          onClose={() => setDialog(undefined)}
        />
      )}
    </>
  );
}

const tones = {
  neutral: "bg-canvas text-ink",
  info: "bg-accent-soft text-accent-strong",
  warning: "bg-warning-soft text-warning",
  success: "bg-success-soft text-success",
};

interface BarProps {
  tone: keyof typeof tones;
  text: string;
  detail?: string;
  children?: ReactNode;
}

function Bar({ tone, text, detail, children }: BarProps) {
  return (
    <div
      role="status"
      className={`flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-2 text-sm ${tones[tone]}`}
    >
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-medium">{text}</p>
        {detail && <p className="whitespace-pre-wrap">{detail}</p>}
      </div>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}
