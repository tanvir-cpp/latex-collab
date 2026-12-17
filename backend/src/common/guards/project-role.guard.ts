import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { isUUID } from 'class-validator';
import { MembersService } from '../../module/members/members.service.js';
import type { AuthRequest } from '../decorators/current-user.decorator.js';
import { PROJECT_ROLES } from '../decorators/project-roles.decorator.js';
import type { ProjectRole } from '../enums/project-role.enum.js';

@Injectable()
export class ProjectRoleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly members: MembersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const { projectId } = request.params;
    if (!isUUID(projectId)) {
      throw new NotFoundException('Project not found');
    }

    const role = await this.members.findRole(
      String(projectId),
      request.user.id,
    );
    if (!role) {
      throw new ForbiddenException('You are not a member of this project');
    }

    const allowed = this.reflector.getAllAndOverride<ProjectRole[] | undefined>(
      PROJECT_ROLES,
      [context.getHandler(), context.getClass()],
    );
    if (allowed && !allowed.includes(role)) {
      throw new ForbiddenException('Your role does not allow this action');
    }

    request.projectRole = role;
    return true;
  }
}
