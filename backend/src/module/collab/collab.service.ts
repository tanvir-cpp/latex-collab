import {
  Hocuspocus,
  type onAuthenticatePayload,
  type onLoadDocumentPayload,
  type onStoreDocumentPayload,
} from '@hocuspocus/server';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUUID } from 'class-validator';
import { Repository } from 'typeorm';
import type { WebSocket } from 'ws';
import { applyUpdate, type Doc, encodeStateAsUpdate } from 'yjs';
import { WRITE_ROLES } from '../../common/enums/project-role.enum.js';
import { TokenService } from '../auth/token.service.js';
import {
  FileKind,
  ProjectFile,
} from '../files/entities/project-file.entity.js';
import { MembersService } from '../members/members.service.js';
import { ProjectsService } from '../projects/projects.service.js';

export const TEXT_NAME = 'content';

interface CollabContext {
  userId: string;
  projectId: string;
}

@Injectable()
export class CollabService {
  private readonly hocuspocus = new Hocuspocus<CollabContext>({
    quiet: true,
    debounce: 1000,
    maxDebounce: 5000,
    onAuthenticate: (payload) => this.authenticate(payload),
    onLoadDocument: (payload) => this.load(payload),
    onStoreDocument: (payload) => this.store(payload),
  });

  constructor(
    @InjectRepository(ProjectFile)
    private readonly files: Repository<ProjectFile>,
    private readonly tokens: TokenService,
    private readonly members: MembersService,
    private readonly projects: ProjectsService,
  ) {}

  connect(webSocket: WebSocket, request: Request) {
    return this.hocuspocus.handleConnection(webSocket, request);
  }

  async close() {
    await this.hocuspocus.destroy();
  }

  private async authenticate({
    token,
    documentName,
    connectionConfig,
  }: onAuthenticatePayload<CollabContext>): Promise<CollabContext> {
    const userId = await this.tokens.verifySocket(token);
    const file = isUUID(documentName)
      ? await this.files.findOneBy({ id: documentName, kind: FileKind.Text })
      : null;
    if (!userId || !file) {
      throw new Error('This file cannot be opened');
    }
    const role = await this.members.findRole(file.projectId, userId);
    if (!role) {
      throw new Error('This file cannot be opened');
    }
    connectionConfig.readOnly = !WRITE_ROLES.includes(role);
    return { userId, projectId: file.projectId };
  }

  private async load({
    document,
    documentName,
  }: onLoadDocumentPayload<CollabContext>) {
    const file = await this.files.findOneOrFail({
      where: { id: documentName },
      select: { id: true, content: true, yjsState: true },
    });
    if (file.yjsState) {
      applyUpdate(document, file.yjsState);
      return;
    }
    document.getText(TEXT_NAME).insert(0, file.content);
    await this.files.update(
      { id: file.id },
      { yjsState: encodeState(document) },
    );
  }

  private async store({
    document,
    documentName,
  }: onStoreDocumentPayload<CollabContext>) {
    const file = await this.files.findOneBy({ id: documentName });
    if (!file) {
      return;
    }
    const content = document.getText(TEXT_NAME).toString();
    await this.files.update(
      { id: file.id },
      { content, yjsState: encodeState(document) },
    );
    if (content !== file.content) {
      await this.projects.markEdited(file.projectId);
    }
  }
}

function encodeState(document: Doc) {
  return Buffer.from(encodeStateAsUpdate(document));
}
