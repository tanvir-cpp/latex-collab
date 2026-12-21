import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { isUUID } from 'class-validator';
import type { Namespace, Socket } from 'socket.io';
import {
  MEMBER_CHANGED,
  MemberChangedEvent,
  PROJECT_DELETED,
  ProjectDeletedEvent,
} from '../../common/events/project.events.js';
import { TokenService } from '../auth/token.service.js';
import { MembersService } from '../members/members.service.js';
import { UsersService } from '../users/users.service.js';
import {
  ChatAssistantService,
  isAssistantQuestion,
} from './chat-assistant.service.js';
import { ChatService } from './chat.service.js';

interface SocketData {
  userId: string;
  userName: string;
  recentSends: number[];
}

type ChatSocket = Socket;

const session = (socket: ChatSocket) => socket.data as SocketData;

const SEND_WINDOW_MS = 10_000;
const SEND_LIMIT = 20;
const roomOf = (projectId: string) => `project:${projectId}`;

@WebSocketGateway({ namespace: 'chat' })
export class ChatGateway implements OnGatewayInit {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  private readonly server: Namespace;

  constructor(
    private readonly tokens: TokenService,
    private readonly members: MembersService,
    private readonly users: UsersService,
    private readonly chat: ChatService,
    private readonly assistant: ChatAssistantService,
  ) {}

  afterInit(server: Namespace) {
    server.use((socket: ChatSocket, next) => {
      const { token } = socket.handshake.auth as { token?: string };
      void this.authenticate(socket, token).then(next);
    });
  }

  @SubscribeMessage('join')
  async join(
    @ConnectedSocket() socket: ChatSocket,
    @MessageBody() projectId: unknown,
  ): Promise<{ ok: boolean; error?: string }> {
    if (!(await this.isMember(socket, projectId))) {
      return { ok: false, error: 'You are not a member of this project' };
    }
    await socket.join(roomOf(projectId as string));
    return { ok: true };
  }

  @SubscribeMessage('send')
  async send(
    @ConnectedSocket() socket: ChatSocket,
    @MessageBody() payload: { projectId?: unknown; body?: unknown },
  ): Promise<{ ok: boolean; error?: string }> {
    const { projectId, body } = payload ?? {};
    if (typeof body !== 'string' || !(await this.isMember(socket, projectId))) {
      return { ok: false, error: 'This message could not be sent' };
    }
    if (this.isSendingTooFast(socket)) {
      return { ok: false, error: 'You are sending messages too quickly' };
    }
    try {
      const message = await this.chat.post(
        projectId as string,
        session(socket).userId,
        body,
      );
      this.server.to(roomOf(message.projectId)).emit('message', message);
      if (isAssistantQuestion(message.body)) {
        void this.assistant
          .reply(message)
          .then((answer) =>
            this.server.to(roomOf(answer.projectId)).emit('message', answer),
          );
      }
      return { ok: true };
    } catch (error) {
      return { ok: false, error: describe(error) };
    }
  }

  @SubscribeMessage('typing')
  async typing(
    @ConnectedSocket() socket: ChatSocket,
    @MessageBody() projectId: unknown,
  ) {
    if (await this.isMember(socket, projectId)) {
      socket.to(roomOf(projectId as string)).emit('typing', {
        projectId,
        userId: session(socket).userId,
        name: session(socket).userName,
      });
    }
  }

  @OnEvent(MEMBER_CHANGED)
  async onMemberChanged({ projectId, userId }: MemberChangedEvent) {
    const sockets = await this.server.in(roomOf(projectId)).fetchSockets();
    const affected = sockets.filter(
      (socket) => (socket.data as SocketData).userId === userId,
    );
    if (affected.length === 0) {
      return;
    }
    if (await this.members.findRole(projectId, userId)) {
      return;
    }
    for (const socket of affected) {
      socket.leave(roomOf(projectId));
      socket.emit('removed', projectId);
    }
  }

  @OnEvent(PROJECT_DELETED)
  onProjectDeleted({ projectId }: ProjectDeletedEvent) {
    this.server.in(roomOf(projectId)).emit('removed', projectId);
    this.server.in(roomOf(projectId)).socketsLeave(roomOf(projectId));
  }

  private async authenticate(
    socket: ChatSocket,
    token: string | undefined,
  ): Promise<Error | undefined> {
    try {
      const userId = await this.tokens.verifySocket(token);
      const user = userId ? await this.users.findById(userId) : null;
      if (!user) {
        return new Error('Please log in to continue');
      }
      socket.data = {
        userId: user.id,
        userName: user.name,
        recentSends: [],
      } satisfies SocketData;
      return undefined;
    } catch (error) {
      this.logger.error(error);
      return new Error('Could not check your login');
    }
  }

  private async isMember(socket: ChatSocket, projectId: unknown) {
    return (
      typeof projectId === 'string' &&
      isUUID(projectId) &&
      (await this.members.findRole(projectId, session(socket).userId)) !== null
    );
  }

  private isSendingTooFast(socket: ChatSocket) {
    const data = session(socket);
    const now = Date.now();
    data.recentSends = data.recentSends.filter(
      (time) => now - time < SEND_WINDOW_MS,
    );
    if (data.recentSends.length >= SEND_LIMIT) {
      return true;
    }
    data.recentSends.push(now);
    return false;
  }
}

function describe(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong';
}
