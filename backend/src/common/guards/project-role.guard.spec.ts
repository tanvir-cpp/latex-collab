import {
  type ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { MembersService } from '../../module/members/members.service.js';
import { ProjectRoles } from '../decorators/project-roles.decorator.js';
import { ProjectRole } from '../enums/project-role.enum.js';
import { ProjectRoleGuard } from './project-role.guard.js';

const PROJECT_ID = 'b3f1c7de-6d0c-4b56-9a51-0d6e3b1f2a11';

class Controller {}

const read = () => undefined;
const write = () => undefined;
ProjectRoles(ProjectRole.Owner, ProjectRole.Editor)(write);

function check(
  role: ProjectRole | null,
  handler: () => void,
  projectId = PROJECT_ID,
) {
  const request = { params: { projectId }, user: { id: 'user-1' } };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => handler,
    getClass: () => Controller,
  } as unknown as ExecutionContext;
  const members = {
    findRole: () => Promise.resolve(role),
  } as unknown as MembersService;
  return new ProjectRoleGuard(new Reflector(), members).canActivate(context);
}

describe('ProjectRoleGuard', () => {
  it('lets any member read', async () => {
    await expect(check(ProjectRole.Viewer, read)).resolves.toBe(true);
  });

  it('lets only writers write', async () => {
    await expect(check(ProjectRole.Editor, write)).resolves.toBe(true);
    await expect(check(ProjectRole.Viewer, write)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('keeps strangers out', async () => {
    await expect(check(null, read)).rejects.toThrow(ForbiddenException);
  });

  it('treats a malformed id as a missing project', async () => {
    await expect(check(ProjectRole.Owner, read, 'nope')).rejects.toThrow(
      NotFoundException,
    );
  });
});
