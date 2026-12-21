import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { ProjectRole } from '../../common/enums/project-role.enum.js';
import { ProjectStatus } from '../../common/enums/project-status.enum.js';
import {
  PROJECT_DELETED,
  ProjectDeletedEvent,
} from '../../common/events/project.events.js';
import {
  FileKind,
  ProjectFile,
} from '../files/entities/project-file.entity.js';
import { ProjectMember } from '../members/entities/project-member.entity.js';
import { User } from '../users/entities/user.entity.js';
import type { UpdateProjectDto } from './dto/update-project.dto.js';
import { Project } from './entities/project.entity.js';
import { newDocument } from './project-template.js';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private readonly projects: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly members: Repository<ProjectMember>,
    @InjectRepository(ProjectFile)
    private readonly files: Repository<ProjectFile>,
    private readonly dataSource: DataSource,
    private readonly events: EventEmitter2,
  ) {}

  findForUser(userId: string) {
    return this.members.find({
      where: { userId },
      relations: { project: { owner: true } },
      order: { project: { updatedAt: 'DESC' } },
    });
  }

  async findOne(id: string) {
    const project = await this.projects.findOne({
      where: { id },
      relations: { owner: true },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }

  async create(title: string, ownerId: string) {
    const id = await this.dataSource.transaction(async (manager) => {
      const owner = await manager.findOneByOrFail(User, { id: ownerId });
      const project = await manager.save(
        manager.create(Project, { title, ownerId }),
      );
      await manager.save(
        manager.create(ProjectMember, {
          projectId: project.id,
          userId: ownerId,
          role: ProjectRole.Owner,
        }),
      );
      await manager.save(
        manager.create(ProjectFile, {
          projectId: project.id,
          path: project.mainFile,
          content: newDocument(title, owner.name),
        }),
      );
      return project.id;
    });
    return this.findOne(id);
  }

  async update(id: string, { title, mainFile }: UpdateProjectDto) {
    if (mainFile) {
      await this.requireTexFile(id, mainFile);
    }
    await this.projects.update({ id }, { title, mainFile });
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.projects.delete({ id });
    this.events.emit(PROJECT_DELETED, new ProjectDeletedEvent(id));
  }

  async changeStatus(
    id: string,
    from: ProjectStatus[],
    to: ProjectStatus,
  ): Promise<boolean> {
    const result = await this.projects.update(
      { id, status: In(from) },
      { status: to },
    );
    return (result.affected ?? 0) > 0;
  }

  async markEdited(id: string) {
    await this.projects.update({ id }, { updatedAt: new Date() });
    await this.projects.update(
      { id, status: ProjectStatus.Approved },
      { status: ProjectStatus.Draft },
    );
  }

  private async requireTexFile(projectId: string, path: string) {
    const exists = await this.files.existsBy({
      projectId,
      path,
      kind: FileKind.Text,
    });
    if (!exists || !path.endsWith('.tex')) {
      throw new BadRequestException(
        'The main file must be a .tex file in this project',
      );
    }
  }
}
