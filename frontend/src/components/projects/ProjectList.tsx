"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/Button";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Project } from "@/types";
import { DeleteProjectDialog, TitleDialog } from "./ProjectDialogs";
import { StatusBadge } from "./StatusBadge";

type OpenDialog =
  | { kind: "create" }
  | { kind: "rename"; project: Project }
  | { kind: "delete"; project: Project };

export function ProjectList() {
  const router = useRouter();
  const [dialog, setDialog] = useState<OpenDialog>();
  const { data, error, mutate } = useSWR("/projects", api.get<Project[]>);
  const close = () => setDialog(undefined);

  async function create(title: string) {
    const project = await api.post<Project>("/projects", { title });
    router.push(`/projects/${project.id}`);
  }

  async function rename(project: Project, title: string) {
    await api.patch(`/projects/${project.id}`, { title });
    await mutate();
    close();
  }

  async function remove(project: Project) {
    await api.delete(`/projects/${project.id}`);
    await mutate();
    close();
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
        <Button onClick={() => setDialog({ kind: "create" })}>
          New project
        </Button>
      </div>

      {error ? (
        <Notice>{errorMessage(error)}</Notice>
      ) : !data ? (
        <Loading label="Loading projects" />
      ) : data.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line bg-surface px-6 py-12 text-center">
          <p className="font-medium">You have no projects yet</p>
          <p className="mt-1 text-sm text-muted">
            Create one, or ask a teammate to share theirs with your email.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
          {data.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              onRename={() => setDialog({ kind: "rename", project })}
              onDelete={() => setDialog({ kind: "delete", project })}
            />
          ))}
        </ul>
      )}

      {dialog?.kind === "create" && (
        <TitleDialog
          heading="New project"
          submitLabel="Create project"
          onSubmit={create}
          onClose={close}
        />
      )}
      {dialog?.kind === "rename" && (
        <TitleDialog
          heading="Rename project"
          submitLabel="Save title"
          initialTitle={dialog.project.title}
          onSubmit={(title) => rename(dialog.project, title)}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteProjectDialog
          project={dialog.project}
          onDelete={() => remove(dialog.project)}
          onClose={close}
        />
      )}
    </section>
  );
}

interface ProjectRowProps {
  project: Project;
  onRename: () => void;
  onDelete: () => void;
}

function ProjectRow({ project, onRename, onDelete }: ProjectRowProps) {
  const canRename = project.role === "owner" || project.role === "editor";
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-0 flex-1 basis-60">
        <Link
          href={`/projects/${project.id}`}
          className="block truncate font-medium hover:text-accent hover:underline"
        >
          {project.title}
        </Link>
        <p className="truncate text-sm text-muted">
          {project.role === "owner"
            ? "Owned by you"
            : `${project.ownerName}’s project, you are ${project.role === "editor" ? "an" : "a"} ${project.role}`}
          {" · "}
          Edited {formatDate(project.updatedAt)}
        </p>
      </div>
      <StatusBadge status={project.status} />
      <div className="flex gap-1">
        {canRename && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRename}
            aria-label={`Rename ${project.title}`}
          >
            Rename
          </Button>
        )}
        {project.role === "owner" && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            aria-label={`Delete ${project.title}`}
          >
            Delete
          </Button>
        )}
      </div>
    </li>
  );
}
