import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  type AiProvider,
  AiProviderError,
  type AiRequest,
  postJson,
} from './ai-provider.js';

const DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
}

@Injectable()
export class GeminiProvider implements AiProvider {
  readonly name = 'gemini';

  constructor(private readonly config: ConfigService) {}

  isConfigured() {
    return Boolean(
      this.config.get('GEMINI_API_KEY') && this.config.get('GEMINI_MODEL'),
    );
  }

  async complete({ system, messages }: AiRequest) {
    const baseUrl = this.config.get<string>(
      'GEMINI_BASE_URL',
      DEFAULT_BASE_URL,
    );
    const model = this.config.getOrThrow<string>('GEMINI_MODEL');
    const data = (await postJson(
      `${baseUrl}/models/${encodeURIComponent(model)}:generateContent`,
      { 'x-goog-api-key': this.config.getOrThrow<string>('GEMINI_API_KEY') },
      {
        systemInstruction: { parts: [{ text: system }] },
        contents: messages.map(({ role, content }) => ({
          role: role === 'assistant' ? 'model' : 'user',
          parts: [{ text: content }],
        })),
      },
    )) as GeminiResponse;
    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('')
      .trim();
    if (!text) {
      throw new AiProviderError('Gemini returned no text');
    }
    return text;
  }
}
