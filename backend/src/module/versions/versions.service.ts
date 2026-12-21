import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  FILE_DELETED,
  FileDeletedEvent,
} from '../../common/events/project.events.js';
import { CollabService } from '../collab/collab.service.js';
import {
  FileKind,
  ProjectFile,
} from '../files/entities/project-file.entity.js';
import { Project } from '../projects/entities/project.entity.js';
import { ProjectsService } from '../projects/projects.service.js';
import {
  type FileSnapshot,
  ProjectVersion,
} from './entities/project-version.entity.js';

@Injectable()
export class VersionsService {
  constructor(
    @InjectRepository(ProjectVersion)
    private readonly versions: Repository<ProjectVersion>,
    @InjectRepository(ProjectFile)
    private readonly files: Repository<ProjectFile>,
    private readonly dataSource: DataSource,
    private readonly collab: CollabService,
    private readonly projects: ProjectsService,
    private readonly events: EventEmitter2,
  ) {}

  findAll(projectId: string) {
    return this.versions.find({
      where: { projectId },
      relations: { author: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(projectId: string, id: string) {
    const version = await this.versions.findOne({
      where: { id, projectId },
      relations: { author: true },
      select: {
        id: true,
        projectId: true,
        name: true,
        mainFile: true,
        snapshot: true,
        createdAt: true,
        author: { id: true, name: true },
      },
    });
    if (!version) {
      throw new NotFoundException('Version not found');
    }
    return version;
  }

  async create(projectId: string, name: string, authorId: string | null) {
    await this.collab.flushProject(projectId);
    const [project, files] = await Promise.all([
      this.projects.findOne(projectId),
      this.files.find({ where: { projectId }, order: { path: 'ASC' } }),
    ]);
    const { id } = await this.versions.save(
      this.versions.create({
        projectId,
        name,
        authorId,
        mainFile: project.mainFile,
        snapshot: files.map(toSnapshot),
      }),
    );
    return this.findOne(projectId, id);
  }

  async restore(projectId: string, id: string, userId: string) {
    const version = await this.findOne(projectId, id);
    await this.create(projectId, `Before restoring “${version.name}”`, userId);

    const current = await this.files.find({ where: { projectId } });
    const wanted = new Map(version.snapshot.map((file) => [file.path, file]));
    const byPath = new Map(current.map((file) => [file.path, file]));
    const removed = current.filter((file) => !wanted.has(file.path));

    await this.dataSource.transaction(async (manager) => {
      const files = manager.getRepository(ProjectFile);
      for (const file of removed) {
        await files.delete({ id: file.id });
      }
      for (const snapshot of version.snapshot) {
        const existing = byPath.get(snapshot.path);
        if (!existing) {
          await files.save(files.create({ projectId, ...snapshot }));
        } else if (snapshot.kind === FileKind.Asset) {
          await files.update(
            { id: existing.id },
            {
              kind: FileKind.Asset,
              storageKey: snapshot.storageKey,
              mimeType: snapshot.mimeType,
            },
          );
        }
      }
      if (wanted.has(version.mainFile)) {
        await manager.update(
          Project,
          { id: projectId },
          { mainFile: version.mainFile },
        );
      }
    });

    for (const file of removed) {
      this.events.emit(FILE_DELETED, new FileDeletedEvent(file.id));
    }
    for (const snapshot of version.snapshot) {
      const existing = byPath.get(snapshot.path);
      if (existing && snapshot.kind === FileKind.Text) {
        await this.collab.replaceContent(existing, snapshot.content);
      }
    }
    await this.projects.markEdited(projectId);
  }
}

function toSnapshot(file: ProjectFile): FileSnapshot {
  return {
    path: file.path,
    kind: file.kind,
    content: file.content,
    storageKey: file.storageKey,
    mimeType: file.mimeType,
  };
}
