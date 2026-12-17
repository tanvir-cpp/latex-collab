import { basename } from 'node:path';
import { FileKind, type ProjectFile } from '../entities/project-file.entity.js';

export class FileResponseDto {
  id: string;
  path: string;
  kind: FileKind;
  assetUrl: string | null;

  static from(file: ProjectFile): FileResponseDto {
    return {
      id: file.id,
      path: file.path,
      kind: file.kind,
      assetUrl: assetUrl(file.projectId, file.storageKey),
    };
  }
}

export function assetUrl(projectId: string, storageKey: string | null) {
  return storageKey
    ? `/projects/${projectId}/assets/${basename(storageKey)}`
    : null;
}
