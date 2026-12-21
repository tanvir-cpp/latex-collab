import { Injectable } from '@nestjs/common';
import { CollabService } from '../collab/collab.service.js';
import { assetUrl } from '../files/dto/file-response.dto.js';
import { FileKind } from '../files/entities/project-file.entity.js';
import { FilesService } from '../files/files.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { VersionsService } from '../versions/versions.service.js';
import type {
  BundleAssetDto,
  BundleTextFileDto,
  CompileBundleDto,
} from './dto/compile-bundle.dto.js';

interface BundledFile {
  path: string;
  kind: FileKind;
  content: string;
  storageKey: string | null;
}

@Injectable()
export class CompileBundleService {
  constructor(
    private readonly projects: ProjectsService,
    private readonly files: FilesService,
    private readonly collab: CollabService,
    private readonly versions: VersionsService,
  ) {}

  async ofVersion(projectId: string, versionId: string) {
    const version = await this.versions.findOne(projectId, versionId);
    return createBundle(projectId, version.mainFile, version.snapshot);
  }

  async current(projectId: string): Promise<CompileBundleDto> {
    await this.collab.flushProject(projectId);
    const [project, files] = await Promise.all([
      this.projects.findOne(projectId),
      this.files.findAll(projectId),
    ]);
    return createBundle(projectId, project.mainFile, files);
  }
}

export function createBundle(
  projectId: string,
  mainFile: string,
  bundled: BundledFile[],
): CompileBundleDto {
  const files: BundleTextFileDto[] = [];
  const assets: BundleAssetDto[] = [];
  for (const { path, kind, content, storageKey } of bundled) {
    const url = assetUrl(projectId, storageKey);
    if (kind === FileKind.Text) {
      files.push({ path, content });
    } else if (url) {
      assets.push({ path, url });
    }
  }
  return { mainFile, files, assets };
}
