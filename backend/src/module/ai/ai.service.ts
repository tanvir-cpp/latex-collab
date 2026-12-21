import {
  BadGatewayException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AiAction, AiMessage } from './entities/ai-message.entity.js';
import { systemPromptFor, userPromptFor } from './prompts.js';
import type { AiProvider } from './providers/ai-provider.js';
import { GeminiProvider } from './providers/gemini.provider.js';
import { OpenRouterProvider } from './providers/openrouter.provider.js';
import { RateLimiter } from './rate-limiter.js';

const REQUESTS_PER_MINUTE = 10;

export interface AiAnswer {
  answer: string;
  provider: string;
}

interface AskOptions {
  projectId: string;
  userId: string;
  action: AiAction;
  text: string;
  detail?: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly limiter = new RateLimiter(REQUESTS_PER_MINUTE, 60_000);
  private readonly providers: AiProvider[];

  constructor(
    gemini: GeminiProvider,
    openRouter: OpenRouterProvider,
    @InjectRepository(AiMessage)
    private readonly messages: Repository<AiMessage>,
  ) {
    this.providers = [gemini, openRouter];
  }

  async ask({
    projectId,
    userId,
    action,
    text,
    detail,
  }: AskOptions): Promise<AiAnswer> {
    const available = this.providers.filter((provider) =>
      provider.isConfigured(),
    );
    if (available.length === 0) {
      throw new ServiceUnavailableException(
        'The AI assistant is not set up on this server',
      );
    }
    if (!this.limiter.tryTake(userId)) {
      throw new HttpException(
        'You are asking the assistant too often. Try again in a minute.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const prompt = userPromptFor(action, text, detail);
    const request = {
      system: systemPromptFor(action),
      messages: [{ role: 'user' as const, content: prompt }],
    };
    for (const provider of available) {
      try {
        const answer = await provider.complete(request);
        await this.messages.save(
          this.messages.create({
            projectId,
            userId,
            action,
            prompt,
            response: answer,
            provider: provider.name,
          }),
        );
        return { answer, provider: provider.name };
      } catch (error) {
        this.logger.warn(`${provider.name} failed: ${describeError(error)}`);
      }
    }
    throw new BadGatewayException(
      'The AI assistant could not answer right now. Please try again later.',
    );
  }
}

function describeError(error: unknown) {
  return error instanceof Error ? error.message : 'unknown error';
}
