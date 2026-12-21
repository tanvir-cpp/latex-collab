"use client";

import { useState } from "react";
import { useCompiler } from "@/components/compiler/CompilerProvider";
import type { Anchor } from "@/components/editor/anchors";
import { Button } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { api } from "@/lib/api";
import { explanationOf, extractCode } from "@/lib/ai-format";
import type { CompileProblem } from "@/lib/latex/log-parser";
import { useAction } from "@/lib/useAction";
import type { AiAnswer } from "@/types";

const CONTEXT_LINES = 5;

type Kind = "fix_error" | "text_to_latex" | "improve";

interface Result {
  kind: Kind;
  answer: AiAnswer;
  original: Anchor | null;
}

export function AiPanel() {
  const { project, activeFile, bridges, setPanel } = useWorkspace();
  const { result: compileResult } = useCompiler();
  const bridge = activeFile ? bridges[activeFile.id] : undefined;
  const [result, setResult] = useState<Result>();
  const [description, setDescription] = useState("");
  const [notice, setNotice] = useState<string>();
  const { error, isRunning, run } = useAction();

  const errors = (compileResult?.problems ?? []).filter(
    (problem) =>
      problem.severity === "error" &&
      problem.file === activeFile?.path &&
      problem.line !== null,
  );

  async function ask(
    kind: Kind,
    text: string,
    original: Anchor | null,
    detail?: string,
  ) {
    const answer = await api.post<AiAnswer>(`/projects/${project.id}/ai`, {
      action: kind,
      text,
      detail,
    });
    setResult({ kind, answer, original });
    setNotice(undefined);
  }

  function fixError(problem: CompileProblem) {
    const around = bridge?.readAround(problem.line ?? 1, CONTEXT_LINES);
    if (!around) {
      setNotice("Could not read the lines around this error.");
      return;
    }
    void run(() =>
      ask("fix_error", around.text, around.anchor, problem.message),
    );
  }

  function improveSelection() {
    const selected = bridge?.readSelectedText();
    if (!selected) {
      setNotice(
        "Select some text in the editor first, at most 8000 characters.",
      );
      return;
    }
    void run(() => ask("improve", selected.text, selected.anchor));
  }

  function apply(code: string) {
    if (!bridge || !result) {
      return;
    }
    if (result.original) {
      const done = bridge.replace(result.original, code);
      setNotice(
        done
          ? "Applied. You can undo it with Ctrl+Z."
          : "The original text has changed, so this was not applied.",
      );
      if (done) {
        setResult(undefined);
      }
    } else {
      bridge.insertAtCursor(code);
      setNotice("Inserted at the cursor.");
    }
  }

  const code = result ? extractCode(result.answer.answer) : null;
  const canEdit = project.role === "owner" || project.role === "editor";

  return (
    <section
      aria-label="AI assistant"
      className="flex h-full flex-col bg-surface"
    >
      <header className="flex h-10 shrink-0 items-center justify-between border-b border-line pr-1 pl-3">
        <h2 className="text-sm font-semibold">AI assistant</h2>
        <button
          type="button"
          aria-label="Close assistant"
          onClick={() => setPanel(null)}
          className="flex size-7 items-center justify-center rounded text-muted hover:bg-canvas hover:text-ink"
        >
          <CloseIcon />
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-3">
        {!canEdit && (
          <Notice tone="info">
            The assistant is for people who can edit. You can still ask it in
            the team chat with @ai.
          </Notice>
        )}
        <Section title="Fix a compile error">
          {errors.length === 0 ? (
            <p className="text-sm text-muted">
              No errors in {activeFile?.path ?? "this file"}. Compile to check.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {errors.map((problem, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="font-mono text-xs text-muted">
                      line {problem.line}:{" "}
                    </span>
                    {problem.message}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isRunning || !canEdit || !bridge}
                    onClick={() => fixError(problem)}
                  >
                    Fix
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Improve selected text">
          <Button
            variant="secondary"
            size="sm"
            disabled={isRunning || !canEdit || !bridge}
            onClick={improveSelection}
          >
            Improve selection
          </Button>
        </Section>

        <Section title="Turn text into LaTeX">
          <label htmlFor="ai-description" className="sr-only">
            Describe what you want
          </label>
          <textarea
            id="ai-description"
            value={description}
            rows={3}
            maxLength={8000}
            placeholder="For example: a table with three columns, name, age and city"
            onChange={(event) => setDescription(event.target.value)}
            className="resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm"
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={isRunning || !canEdit || !bridge || !description.trim()}
            onClick={() =>
              void run(() => ask("text_to_latex", description, null))
            }
          >
            Write LaTeX
          </Button>
        </Section>

        {isRunning && (
          <p role="status" className="text-sm text-muted">
            Asking the assistant…
          </p>
        )}
        {error && <Notice>{error}</Notice>}
        {notice && <Notice tone="info">{notice}</Notice>}

        {result && (
          <section
            aria-label="Assistant answer"
            className="flex flex-col gap-2"
          >
            <h3 className="text-sm font-semibold">Suggestion</h3>
            {code && (
              <pre className="max-h-64 overflow-auto rounded border border-line bg-canvas p-2 font-mono text-xs whitespace-pre-wrap">
                {code}
              </pre>
            )}
            <p className="text-sm whitespace-pre-wrap">
              {code
                ? explanationOf(result.answer.answer)
                : result.answer.answer}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {code && canEdit && (
                <Button size="sm" onClick={() => apply(code)}>
                  {result.original
                    ? "Replace the original"
                    : "Insert at cursor"}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setResult(undefined)}
              >
                Dismiss
              </Button>
              <span className="ml-auto text-xs text-muted">
                via {result.answer.provider}
              </span>
            </div>
          </section>
        )}
      </div>
    </section>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}
