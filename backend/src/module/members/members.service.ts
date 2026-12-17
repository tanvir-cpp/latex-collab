import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ProjectRole } from '../../common/enums/project-role.enum.js';
import { ProjectMember } from './entities/project-member.entity.js';

@Injectable()
export class MembersService {
  constructor(
    @InjectRepository(ProjectMember)
    private readonly members: Repository<ProjectMember>,
  ) {}

  async findRole(
    projectId: string,
    userId: string,
  ): Promise<ProjectRole | null> {
    const member = await this.members.findOneBy({ projectId, userId });
    return member?.role ?? null;
  }
}
