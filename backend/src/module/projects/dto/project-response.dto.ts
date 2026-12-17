import { ProjectRole } from '../../../common/enums/project-role.enum.js';
import { ProjectStatus } from '../../../common/enums/project-status.enum.js';
import type { Project } from '../entities/project.entity.js';

export class ProjectResponseDto {
  id: string;
  title: string;
  mainFile: string;
  status: ProjectStatus;
  role: ProjectRole;
  ownerName: string;
  updatedAt: Date;

  static from(project: Project, role: ProjectRole): ProjectResponseDto {
    return {
      id: project.id,
      title: project.title,
      mainFile: project.mainFile,
      status: project.status,
      role,
      ownerName: project.owner.name,
      updatedAt: project.updatedAt,
    };
  }
}
