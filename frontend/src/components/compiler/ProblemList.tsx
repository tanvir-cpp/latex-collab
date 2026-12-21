"use client";

import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import type { CompileResult } from "@/lib/latex/compiler";
import type { CompileProblem } from "@/lib/latex/log-parser";

export function ProblemList({ result }: { result: CompileResult }) {
  const { problems, log, pdf } = result;
  if (pdf && problems.length === 0) {
    return null;
  }
  return (
    <section
      aria-label="Compile problems"
      className="max-h-1/2 shrink-0 overflow-y-auto border-b border-line bg-surface"
    >
      {!pdf && (
        <p className="bg-danger-soft px-3 py-2 text-sm font-medium text-danger">
          The PDF could not be updated.
          {problems.length === 0 && " Open the full log to see why."}
        </p>
      )}
      <ul className="divide-y divide-line">
        {problems.map((problem, index) => (
          <ProblemRow key={index} problem={problem} />
        ))}
      </ul>
      <details className="border-t border-line px-3 py-2 text-xs">
        <summary className="cursor-pointer text-muted">Full log</summary>
        <pre className="mt-2 overflow-x-auto font-mono whitespace-pre-wrap">
          {log}
        </pre>
      </details>
    </section>
  );
}

function ProblemRow({ problem }: { problem: CompileProblem }) {
  const { files, openLine } = useWorkspace();
  const { file, line, message, severity } = problem;
  const isInProject = files.some((candidate) => candidate.path === file);
  return (
    <li className="flex flex-col items-start gap-1 px-3 py-2 text-sm">
      <p>
        <span
          className={`font-medium ${severity === "error" ? "text-danger" : "text-warning"}`}
        >
          {severity === "error" ? "Error: " : "Warning: "}
        </span>
        {message}
      </p>
      {file && isInProject && (
        <button
          type="button"
          onClick={() => openLine(file, line)}
          className="font-mono text-xs text-accent underline"
        >
          {line ? `${file}, line ${line}` : file}
        </button>
      )}
    </li>
  );
}
