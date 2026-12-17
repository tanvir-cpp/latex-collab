"use client";

import Link from "next/link";
import useSWR from "swr";
import { StatusBadge } from "@/components/projects/StatusBadge";
import { buttonClass } from "@/components/ui/Button";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { api, errorMessage } from "@/lib/api";
import type { Project } from "@/types";

export function Workspace({ projectId }: { projectId: string }) {
  const { data: project, error } = useSWR(
    `/projects/${projectId}`,
    api.get<Project>,
  );

  if (error && !project) {
    return (
      <div className="mx-auto mt-16 flex max-w-md flex-col items-start gap-4 px-4">
        <Notice>{errorMessage(error)}</Notice>
        <Link href="/projects" className={buttonClass("secondary")}>
          Back to projects
        </Link>
      </div>
    );
  }
  if (!project) {
    return <Loading label="Opening project" />;
  }

  return (
    <header className="flex h-14 items-center gap-3 border-b border-line bg-surface px-4">
      <Link href="/projects" className="text-sm text-muted hover:text-ink">
        Projects
      </Link>
      <span aria-hidden="true" className="text-line">
        /
      </span>
      <h1 className="truncate font-semibold">{project.title}</h1>
      <StatusBadge status={project.status} />
    </header>
  );
}
