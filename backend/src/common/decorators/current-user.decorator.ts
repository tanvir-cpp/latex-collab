import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { ProjectRole } from '../enums/project-role.enum.js';

export interface AuthUser {
  id: string;
}

export interface AuthRequest extends Request {
  user: AuthUser;
  projectRole?: ProjectRole;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser =>
    context.switchToHttp().getRequest<AuthRequest>().user,
);

export const CurrentRole = createParamDecorator(
  (_data: unknown, context: ExecutionContext): ProjectRole | undefined =>
    context.switchToHttp().getRequest<AuthRequest>().projectRole,
);
