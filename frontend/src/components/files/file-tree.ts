import type { ProjectFile } from "@/types";

export interface FileFolder {
  name: string;
  path: string;
  folders: FileFolder[];
  files: ProjectFile[];
}

const newFolder = (name: string, path: string): FileFolder => ({
  name,
  path,
  folders: [],
  files: [],
});

export function buildTree(files: ProjectFile[]) {
  const root = newFolder("", "");
  for (const file of files) {
    let folder = root;
    for (const name of file.path.split("/").slice(0, -1)) {
      let next = folder.folders.find((child) => child.name === name);
      if (!next) {
        next = newFolder(name, folder.path ? `${folder.path}/${name}` : name);
        folder.folders.push(next);
      }
      folder = next;
    }
    folder.files.push(file);
  }
  return root;
}

export const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);
