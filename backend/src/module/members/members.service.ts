import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProjectRole } from '../../common/enums/project-role.enum.js';
import {
  MEMBER_CHANGED,
  MemberChangedEvent,
} from '../../common/events/project.events.js';
import { isUniqueViolation } from '../../common/filters/all-exceptions.filter.js';
import { UsersService } from '../users/users.service.js';
import { ProjectMember } from './entities/project-member.entity.js';

@Injectable()
export class MembersService {
  constructor(
    @InjectRepository(ProjectMember)
    private readonly members: Repository<ProjectMember>,
    private readonly users: UsersService,
    private readonly events: EventEmitter2,
  ) {}

  async findRole(
    projectId: string,
    userId: string,
  ): Promise<ProjectRole | null> {
    const member = await this.members.findOneBy({ projectId, userId });
    return member?.role ?? null;
  }

  findAll(projectId: string) {
    return this.members.find({
      where: { projectId },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
  }

  async add(projectId: string, email: string, role: ProjectRole) {
    const user = await this.users.findByEmail(email);
    if (!user) {
      throw new NotFoundException(
        'Nobody has an account with that email yet. Ask them to register first.',
      );
    }
    try {
      const { id } = await this.members.save(
        this.members.create({ projectId, userId: user.id, role }),
      );
      return await this.findOne(projectId, id);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(`${user.name} is already in this project`);
      }
      throw error;
    }
  }

  async changeRole(projectId: string, id: string, role: ProjectRole) {
    const member = await this.findOne(projectId, id);
    this.requireNotOwner(member);
    await this.members.update({ id }, { role });
    this.announce(member);
    return this.findOne(projectId, id);
  }

  async remove(projectId: string, id: string) {
    const member = await this.findOne(projectId, id);
    this.requireNotOwner(member);
    await this.members.delete({ id });
    this.announce(member);
  }

  async findOne(projectId: string, id: string) {
    const member = await this.members.findOne({
      where: { id, projectId },
      relations: { user: true },
    });
    if (!member) {
      throw new NotFoundException('Member not found');
    }
    return member;
  }

  private requireNotOwner(member: ProjectMember) {
    if (member.role === ProjectRole.Owner) {
      throw new BadRequestException('The owner of a project cannot be changed');
    }
  }

  private announce({ projectId, userId }: ProjectMember) {
    this.events.emit(MEMBER_CHANGED, new MemberChangedEvent(projectId, userId));
  }
}
