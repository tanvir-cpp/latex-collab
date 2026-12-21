import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type AiProvider,
  AiProviderError,
  type AiRequest,
  postJson,
} from './ai-provider.js';

const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';

interface OpenRouterResponse {
  choices?: { message?: { content?: string | null } }[];
}

@Injectable()
export class OpenRouterProvider implements AiProvider {
  readonly name = 'openrouter';

  constructor(private readonly config: ConfigService) {}

  isConfigured() {
    return Boolean(
      this.config.get('OPENROUTER_API_KEY') &&
      this.config.get('OPENROUTER_MODEL'),
    );
  }

  async complete({ system, messages }: AiRequest) {
    const baseUrl = this.config.get<string>(
      'OPENROUTER_BASE_URL',
      DEFAULT_BASE_URL,
    );
    const data = (await postJson(
      `${baseUrl}/chat/completions`,
      {
        Authorization: `Bearer ${this.config.getOrThrow<string>('OPENROUTER_API_KEY')}`,
      },
      {
        model: this.config.getOrThrow<string>('OPENROUTER_MODEL'),
        messages: [{ role: 'system', content: system }, ...messages],
      },
    )) as OpenRouterResponse;
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new AiProviderError('OpenRouter returned no text');
    }
    return text;
  }
}
