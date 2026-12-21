import { FileKind } from '../../files/entities/project-file.entity.js';
import type { ProjectVersion } from '../entities/project-version.entity.js';
import { VersionResponseDto } from './version-response.dto.js';

export class VersionFileDto {
  path: string;
  kind: FileKind;
  content: string;
}

export class VersionDetailDto extends VersionResponseDto {
  mainFile: string;
  files: VersionFileDto[];

  static fromVersion(version: ProjectVersion): VersionDetailDto {
    const { id, name, authorName, createdAt } =
      VersionResponseDto.from(version);
    return {
      id,
      name,
      authorName,
      createdAt,
      mainFile: version.mainFile,
      files: version.snapshot.map(({ path, kind, content }) => ({
        path,
        kind,
        content,
      })),
    };
  }
}
