import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

export interface FakeAi {
  url: string;
  calls: {
    path: string;
    headers: Record<string, unknown>;
    body: Record<string, unknown>;
  }[];
  mode: 'ok' | 'fail' | 'empty';
  close: () => Promise<void>;
}

export async function startFakeAi(reply: string): Promise<FakeAi> {
  const calls: FakeAi['calls'] = [];
  const fake: Partial<FakeAi> = { calls, mode: 'ok' };
  const server: Server = createServer((request, response) => {
    let raw = '';
    request.on('data', (chunk: Buffer) => (raw += chunk.toString()));
    request.on('end', () => {
      calls.push({
        path: request.url ?? '',
        headers: request.headers,
        body: JSON.parse(raw || '{}') as Record<string, unknown>,
      });
      response.setHeader('content-type', 'application/json');
      if (fake.mode === 'fail') {
        response.statusCode = 500;
        response.end('{"error":"broken"}');
        return;
      }
      const text = fake.mode === 'empty' ? '' : reply;
      response.end(
        JSON.stringify(
          request.url?.includes('generateContent')
            ? { candidates: [{ content: { parts: [{ text }] } }] }
            : { choices: [{ message: { content: text } }] },
        ),
      );
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  fake.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  fake.close = () =>
    new Promise<void>((resolve) => server.close(() => resolve()));
  return fake as FakeAi;
}
