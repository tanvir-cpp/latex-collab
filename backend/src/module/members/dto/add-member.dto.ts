import { IsEmail, IsIn } from 'class-validator';
import { NormalizeEmail } from '../../../common/decorators/normalize.decorator.js';
import { ProjectRole } from '../../../common/enums/project-role.enum.js';

export const ASSIGNABLE_ROLES = [
  ProjectRole.Editor,
  ProjectRole.Reviewer,
  ProjectRole.Viewer,
];

export class AddMemberDto {
  @NormalizeEmail()
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @IsIn(ASSIGNABLE_ROLES, { message: 'Choose editor, reviewer or viewer' })
  role: ProjectRole;
}
