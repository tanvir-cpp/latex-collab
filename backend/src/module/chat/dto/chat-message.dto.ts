import type { ChatMessage } from '../entities/chat-message.entity.js';

export class ChatMessageDto {
  id: string;
  projectId: string;
  authorId: string | null;
  authorName: string;
  fromAi: boolean;
  body: string;
  createdAt: Date;

  static from(message: ChatMessage): ChatMessageDto {
    return {
      id: message.id,
      projectId: message.projectId,
      authorId: message.authorId,
      authorName: message.fromAi
        ? 'AI assistant'
        : (message.author?.name ?? 'Former member'),
      fromAi: message.fromAi,
      body: message.body,
      createdAt: message.createdAt,
    };
  }
}
