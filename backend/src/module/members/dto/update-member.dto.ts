import { IsIn } from 'class-validator';
import { ProjectRole } from '../../../common/enums/project-role.enum.js';
import { ASSIGNABLE_ROLES } from './add-member.dto.js';

export class UpdateMemberDto {
  @IsIn(ASSIGNABLE_ROLES, { message: 'Choose editor, reviewer or viewer' })
  role: ProjectRole;
}
