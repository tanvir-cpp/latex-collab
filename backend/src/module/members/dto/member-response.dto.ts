import { ProjectRole } from '../../../common/enums/project-role.enum.js';
import type { ProjectMember } from '../entities/project-member.entity.js';

export class MemberResponseDto {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: ProjectRole;

  static from(member: ProjectMember): MemberResponseDto {
    return {
      id: member.id,
      userId: member.userId,
      name: member.user.name,
      email: member.user.email,
      role: member.role,
    };
  }
}
