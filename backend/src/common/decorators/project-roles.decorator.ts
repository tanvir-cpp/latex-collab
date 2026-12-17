import { SetMetadata } from '@nestjs/common';
import type { ProjectRole } from '../enums/project-role.enum.js';

export const PROJECT_ROLES = 'projectRoles';
export const ProjectRoles = (...roles: ProjectRole[]) =>
  SetMetadata(PROJECT_ROLES, roles);
