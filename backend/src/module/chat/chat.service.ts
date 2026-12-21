import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { And, LessThan, MoreThan, Not, Repository } from 'typeorm';
import { ProjectMember } from '../members/entities/project-member.entity.js';
import { ChatMessageDto } from './dto/chat-message.dto.js';
import { ChatMessage } from './entities/chat-message.entity.js';
import { ChatRead } from './entities/chat-read.entity.js';

export const MAX_MESSAGE_LENGTH = 2000;
const DEFAULT_PAGE_SIZE = 50;

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(ChatMessage)
    private readonly messages: Repository<ChatMessage>,
    @InjectRepository(ChatRead)
    private readonly reads: Repository<ChatRead>,
    @InjectRepository(ProjectMember)
    private readonly members: Repository<ProjectMember>,
  ) {}

  async post(projectId: string, authorId: string | null, text: string) {
    const body = text.trim();
    if (!body) {
      throw new BadRequestException('Write a message first');
    }
    if (body.length > MAX_MESSAGE_LENGTH) {
      throw new BadRequestException(
        `Messages can have at most ${MAX_MESSAGE_LENGTH} characters`,
      );
    }
    const { id } = await this.messages.save(
      this.messages.create({
        projectId,
        authorId,
        body,
        fromAi: authorId === null,
      }),
    );
    const saved = await this.messages.findOneOrFail({
      where: { id },
      relations: { author: true },
    });
    return ChatMessageDto.from(saved);
  }

  async history(projectId: string, before: Date | undefined, limit?: number) {
    const found = await this.messages.find({
      where: { projectId, ...(before && { createdAt: LessThan(before) }) },
      relations: { author: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: limit ?? DEFAULT_PAGE_SIZE,
    });
    return found.reverse().map((message) => ChatMessageDto.from(message));
  }

  async unreadCount(projectId: string, userId: string) {
    const [read, member] = await Promise.all([
      this.reads.findOneBy({ projectId, userId }),
      this.members.findOneBy({ projectId, userId }),
    ]);
    const since = read?.lastReadAt ?? member?.createdAt ?? new Date();
    return this.messages.countBy({
      projectId,
      createdAt: MoreThan(since),
      authorId: And(Not(userId)),
    });
  }

  async markRead(projectId: string, userId: string) {
    await this.reads.upsert({ projectId, userId, lastReadAt: new Date() }, [
      'projectId',
      'userId',
    ]);
  }
}
