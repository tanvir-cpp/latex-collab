import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  FILE_DELETED,
  FileDeletedEvent,
} from '../../common/events/project.events.js';
import { isUniqueViolation } from '../../common/filters/all-exceptions.filter.js';
import { Project } from '../projects/entities/project.entity.js';
import { ProjectsService } from '../projects/projects.service.js';
import { StorageService } from '../storage/storage.service.js';
import { detectAssetType } from './asset-type.js';
import { FileKind, ProjectFile } from './entities/project-file.entity.js';
import { extensionOf, isTextPath } from './file-path.js';

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(ProjectFile)
    private readonly files: Repository<ProjectFile>,
    private readonly dataSource: DataSource,
    private readonly projects: ProjectsService,
    private readonly storage: StorageService,
    private readonly events: EventEmitter2,
  ) {}

  findAll(projectId: string) {
    return this.files.find({ where: { projectId }, order: { path: 'ASC' } });
  }

  async findOne(projectId: string, id: string) {
    const file = await this.files.findOneBy({ id, projectId });
    if (!file) {
      throw new NotFoundException('File not found');
    }
    return file;
  }

  async createText(projectId: string, path: string) {
    if (!isTextPath(path)) {
      throw new BadRequestException(
        'New files must end in .tex, .bib, .bst, .cls, .sty or .txt',
      );
    }
    return this.insert({ projectId, path, kind: FileKind.Text });
  }

  async createAsset(projectId: string, path: string, content: Buffer) {
    const type = detectAssetType(content);
    if (!type) {
      throw new BadRequestException('Upload a PNG, JPEG or PDF file');
    }
    this.requireMatchingEnding(path, type.extension);
    await this.requireFreePath(projectId, path);
    const storageKey = await this.storage.save(
      projectId,
      type.extension,
      content,
    );
    return this.insert({
      projectId,
      path,
      kind: FileKind.Asset,
      storageKey,
      mimeType: type.mimeType,
    });
  }

  async rename(projectId: string, id: string, path: string) {
    const file = await this.findOne(projectId, id);
    this.requireMatchingEnding(path, extensionOf(file.path));
    try {
      await this.dataSource.transaction(async (manager) => {
        await manager.update(ProjectFile, { id }, { path });
        await manager.update(
          Project,
          { id: projectId, mainFile: file.path },
          { mainFile: path },
        );
      });
    } catch (error) {
      throw pathError(error, path);
    }
    await this.projects.markEdited(projectId);
    return this.findOne(projectId, id);
  }

  async remove(projectId: string, id: string) {
    const file = await this.findOne(projectId, id);
    const { mainFile } = await this.projects.findOne(projectId);
    if (file.path === mainFile) {
      throw new BadRequestException(
        'Choose another main file before deleting this one',
      );
    }
    await this.files.delete({ id });
    this.events.emit(FILE_DELETED, new FileDeletedEvent(id));
    await this.projects.markEdited(projectId);
  }

  private async insert(values: Partial<ProjectFile>) {
    try {
      const file = await this.files.save(this.files.create(values));
      await this.projects.markEdited(file.projectId);
      return file;
    } catch (error) {
      throw pathError(error, values.path);
    }
  }

  private async requireFreePath(projectId: string, path: string) {
    if (await this.files.existsBy({ projectId, path })) {
      throw new ConflictException(`${path} already exists`);
    }
  }

  private requireMatchingEnding(path: string, extension: string) {
    const normalize = (ending: string) => (ending === 'jpeg' ? 'jpg' : ending);
    if (normalize(extensionOf(path)) !== normalize(extension)) {
      throw new BadRequestException(`The name must end in .${extension}`);
    }
  }
}

function pathError(error: unknown, path: string | undefined) {
  return isUniqueViolation(error)
    ? new ConflictException(`${path} already exists`)
    : error;
}
