import type { ProjectVersion } from '../entities/project-version.entity.js';

export class VersionResponseDto {
  id: string;
  name: string;
  authorName: string | null;
  createdAt: Date;

  static from(version: ProjectVersion): VersionResponseDto {
    return {
      id: version.id,
      name: version.name,
      authorName: version.author?.name ?? null,
      createdAt: version.createdAt,
    };
  }
}
