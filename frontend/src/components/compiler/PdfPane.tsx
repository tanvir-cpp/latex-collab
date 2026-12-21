"use client";

import dynamic from "next/dynamic";
import { useEffect, useEffectEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useCompiler } from "./CompilerProvider";
import { ProblemList } from "./ProblemList";

const PdfViewer = dynamic(() => import("./PdfViewer"), {
  ssr: false,
  loading: () => <Loading label="Opening PDF" />,
});

export function PdfPane() {
  const { project } = useWorkspace();
  const { activity, result, pdf, failure, sourceLabel, compile } =
    useCompiler();
  const isBusy = activity.kind !== "idle";

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "s") {
      event.preventDefault();
      void compile();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  function download() {
    if (!pdf) {
      return;
    }
    const url = URL.createObjectURL(
      new Blob([pdf], { type: "application/pdf" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${project.title}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section aria-label="PDF preview" className="flex h-full flex-col">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-line bg-surface px-3">
        <Button
          size="sm"
          className="h-7"
          disabled={isBusy}
          title="Ctrl+S"
          onClick={() => void compile()}
        >
          Compile
        </Button>
        <span role="status" className="truncate text-xs text-muted">
          {activity.kind === "compiling" && "Compiling…"}
          {activity.kind === "downloading" &&
            `Getting LaTeX packages, ${activity.percent}%`}
        </span>
        {pdf && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-7"
            onClick={download}
          >
            Download PDF
          </Button>
        )}
      </div>
      {sourceLabel && pdf && (
        <p className="border-b border-line bg-accent-soft px-3 py-1.5 text-xs text-accent-strong">
          Showing {sourceLabel}. Press Compile to show the current files.
        </p>
      )}
      {failure && (
        <div className="p-3">
          <Notice>{failure}</Notice>
        </div>
      )}
      {result && <ProblemList result={result} />}
      <div className="min-h-0 flex-1">
        {pdf ? (
          <PdfViewer pdf={pdf} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 px-6 text-center text-sm text-muted">
            <p className="font-medium text-ink">No PDF yet</p>
            <p>
              Press Compile or Ctrl+S. The first time, your browser downloads
              about 125 MB of LaTeX files and keeps them.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
