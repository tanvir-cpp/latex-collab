export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiRequest {
  system: string;
  messages: AiMessage[];
}

export interface AiProvider {
  readonly name: string;
  isConfigured(): boolean;
  complete(request: AiRequest): Promise<string>;
}

export class AiProviderError extends Error {}

export const REQUEST_TIMEOUT_MS = 30_000;

export async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new AiProviderError('The AI service could not be reached');
  }
  if (!response.ok) {
    throw new AiProviderError(`The AI service answered ${response.status}`);
  }
  return response.json();
}
