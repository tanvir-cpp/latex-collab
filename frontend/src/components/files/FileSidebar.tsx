"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FileIcon, FolderIcon, ImageIcon } from "@/components/ui/icons";
import { Menu, type MenuItem } from "@/components/ui/Menu";
import { Notice } from "@/components/ui/Notice";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { api } from "@/lib/api";
import { useAction } from "@/lib/useAction";
import type { ProjectFile } from "@/types";
import { buildTree, fileName, type FileFolder } from "./file-tree";
import { DeleteFileDialog, PathDialog } from "./FileDialogs";

type OpenDialog =
  | { kind: "create" }
  | { kind: "rename"; file: ProjectFile }
  | { kind: "delete"; file: ProjectFile };

const cleanFileName = (name: string) => name.replace(/[^A-Za-z0-9_.-]+/g, "-");

export function FileSidebar() {
  const { project, files, canWrite, openFile, refreshFiles, refreshProject } =
    useWorkspace();
  const [dialog, setDialog] = useState<OpenDialog>();
  const uploadRef = useRef<HTMLInputElement>(null);
  const { error, isRunning, run } = useAction();
  const base = `/projects/${project.id}`;
  const close = () => setDialog(undefined);

  async function create(path: string) {
    const file = await api.post<ProjectFile>(`${base}/files`, { path });
    await refreshFiles();
    openFile(file.id);
    close();
  }

  async function rename(file: ProjectFile, path: string) {
    await api.patch(`${base}/files/${file.id}`, { path });
    await Promise.all([refreshFiles(), refreshProject()]);
    close();
  }

  async function remove(file: ProjectFile) {
    await api.delete(`${base}/files/${file.id}`);
    await refreshFiles();
    close();
  }

  async function makeMain(file: ProjectFile) {
    await api.patch(base, { mainFile: file.path });
    await refreshProject();
  }

  function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    const form = new FormData();
    form.set("path", `images/${cleanFileName(file.name)}`);
    form.set("file", file);
    void run(async () => {
      const uploaded = await api.post<ProjectFile>(`${base}/uploads`, form);
      await refreshFiles();
      openFile(uploaded.id);
    });
  }

  function menuFor(file: ProjectFile): MenuItem[] {
    const canBeMain =
      file.path.endsWith(".tex") && file.path !== project.mainFile;
    return [
      ...(canBeMain
        ? [
            {
              label: "Use as main file",
              onSelect: () => void run(() => makeMain(file)),
            },
          ]
        : []),
      {
        label: "Rename or move",
        onSelect: () => setDialog({ kind: "rename", file }),
      },
      {
        label: "Delete",
        isDanger: true,
        onSelect: () => setDialog({ kind: "delete", file }),
      },
    ];
  }

  return (
    <nav aria-label="Files" className="flex h-full flex-col">
      {canWrite && (
        <div className="flex gap-2 border-b border-line p-2">
          <Button
            variant="secondary"
            size="sm"
            className="flex-1"
            onClick={() => setDialog({ kind: "create" })}
          >
            New file
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="flex-1"
            disabled={isRunning}
            onClick={() => uploadRef.current?.click()}
          >
            Upload
          </Button>
          <input
            ref={uploadRef}
            type="file"
            accept=".png,.jpg,.jpeg,.pdf"
            aria-label="Upload an image or PDF"
            onChange={handleUpload}
            hidden
          />
        </div>
      )}
      {error && (
        <div className="p-2">
          <Notice>{error}</Notice>
        </div>
      )}
      <div className="flex-1 overflow-y-auto p-2">
        <FolderItems
          folder={buildTree(files)}
          menuFor={canWrite ? menuFor : undefined}
        />
      </div>

      {dialog?.kind === "create" && (
        <PathDialog
          heading="New file"
          submitLabel="Create file"
          initialPath=""
          onSubmit={create}
          onClose={close}
        />
      )}
      {dialog?.kind === "rename" && (
        <PathDialog
          heading="Rename or move file"
          submitLabel="Save path"
          initialPath={dialog.file.path}
          onSubmit={(path) => rename(dialog.file, path)}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <DeleteFileDialog
          file={dialog.file}
          onDelete={() => remove(dialog.file)}
          onClose={close}
        />
      )}
    </nav>
  );
}

interface FolderItemsProps {
  folder: FileFolder;
  menuFor?: (file: ProjectFile) => MenuItem[];
}

function FolderItems({ folder, menuFor }: FolderItemsProps) {
  return (
    <ul className="flex flex-col gap-0.5">
      {folder.folders.map((child) => (
        <li key={child.path}>
          <div className="flex h-8 items-center gap-2 px-2 text-sm text-muted">
            <FolderIcon />
            <span className="truncate">{child.name}</span>
          </div>
          <div className="ml-4 border-l border-line pl-1">
            <FolderItems folder={child} menuFor={menuFor} />
          </div>
        </li>
      ))}
      {folder.files.map((file) => (
        <FileRow key={file.id} file={file} menu={menuFor?.(file)} />
      ))}
    </ul>
  );
}

function FileRow({ file, menu }: { file: ProjectFile; menu?: MenuItem[] }) {
  const { project, activeFile, openFile } = useWorkspace();
  const isActive = activeFile?.id === file.id;
  return (
    <li
      className={`flex items-center rounded pr-1 ${isActive ? "bg-accent-soft text-accent-strong" : "hover:bg-canvas"}`}
    >
      <button
        type="button"
        aria-current={isActive ? "true" : undefined}
        onClick={() => openFile(file.id)}
        className="flex h-8 min-w-0 flex-1 items-center gap-2 px-2 text-left text-sm"
      >
        {file.kind === "asset" ? <ImageIcon /> : <FileIcon />}
        <span className="truncate">{fileName(file.path)}</span>
        {file.path === project.mainFile && (
          <span className="text-xs text-muted">main</span>
        )}
      </button>
      {menu && <Menu label={`Actions for ${file.path}`} items={menu} />}
    </li>
  );
}
