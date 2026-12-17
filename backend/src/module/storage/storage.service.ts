import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import {
  PROJECT_DELETED,
  ProjectDeletedEvent,
} from '../../common/events/project.events.js';

@Injectable()
export class StorageService {
  private readonly root: string;

  constructor(config: ConfigService) {
    this.root = resolve(config.getOrThrow<string>('UPLOAD_DIR'));
  }

  async save(projectId: string, extension: string, content: Buffer) {
    const key = `${projectId}/${randomUUID()}.${extension}`;
    const path = resolve(this.root, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
    return key;
  }

  async read(key: string) {
    try {
      return await readFile(resolve(this.root, key));
    } catch {
      throw new NotFoundException('File not found');
    }
  }

  @OnEvent(PROJECT_DELETED)
  async removeProject({ projectId }: ProjectDeletedEvent) {
    await rm(resolve(this.root, projectId), { recursive: true, force: true });
  }
}
