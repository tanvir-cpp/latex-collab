"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/projects/StatusBadge";
import { useWorkspace } from "./WorkspaceProvider";

export function WorkspaceHeader() {
  const { project } = useWorkspace();
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface px-4">
      <Link href="/projects" className="text-sm text-muted hover:text-ink">
        Projects
      </Link>
      <span aria-hidden="true" className="text-line">
        /
      </span>
      <h1 className="min-w-0 truncate font-semibold">{project.title}</h1>
      <StatusBadge status={project.status} />
    </header>
  );
}
