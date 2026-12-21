import { Injectable } from '@nestjs/common';
import { MAX_MESSAGE_LENGTH } from './chat.service.js';
import { ChatService } from './chat.service.js';
import { AiService } from '../ai/ai.service.js';
import { AiAction } from '../ai/entities/ai-message.entity.js';
import type { ChatMessageDto } from './dto/chat-message.dto.js';

const MENTION = /^@ai\b[\s,:]*/i;
const CONTEXT_MESSAGES = 10;

export const isAssistantQuestion = (body: string) => MENTION.test(body.trim());

@Injectable()
export class ChatAssistantService {
  constructor(
    private readonly chat: ChatService,
    private readonly ai: AiService,
  ) {}

  async reply(question: ChatMessageDto): Promise<ChatMessageDto> {
    const text = question.body.replace(MENTION, '').trim();
    if (!question.authorId || !text) {
      return this.say(question.projectId, 'Ask me something after @ai.');
    }
    try {
      const recent = await this.chat.history(
        question.projectId,
        question.createdAt,
        CONTEXT_MESSAGES,
      );
      const { answer } = await this.ai.ask({
        projectId: question.projectId,
        userId: question.authorId,
        action: AiAction.Chat,
        text,
        detail: recent
          .map((message) => `${message.authorName}: ${message.body}`)
          .join('\n'),
      });
      return await this.say(question.projectId, answer);
    } catch (error) {
      return this.say(
        question.projectId,
        error instanceof Error ? error.message : 'The assistant failed.',
      );
    }
  }

  private say(projectId: string, text: string) {
    const body =
      text.length > MAX_MESSAGE_LENGTH
        ? `${text.slice(0, MAX_MESSAGE_LENGTH - 1)}…`
        : text;
    return this.chat.post(projectId, null, body);
  }
}
