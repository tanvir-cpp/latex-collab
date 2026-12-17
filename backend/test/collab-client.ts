import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { HocuspocusProvider } from '@hocuspocus/provider';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Doc } from 'yjs';
import type { Agent } from './test-app.js';

async function socketToken(agent: Agent) {
  const { body } = await agent.get('/api/auth/socket-token').expect(200);
  return (body as { token: string }).token;
}

export async function openFile(
  app: NestExpressApplication,
  agent: Agent,
  fileId: string,
) {
  const server = app.getHttpServer() as Server;
  const { port } = server.address() as AddressInfo;
  const document = new Doc();
  const provider = new HocuspocusProvider({
    url: `ws://127.0.0.1:${port}/collab`,
    name: fileId,
    document,
    token: () => socketToken(agent),
  });
  await new Promise<void>((resolve, reject) => {
    provider.on('synced', () => resolve());
    provider.on('authenticationFailed', () => {
      provider.destroy();
      reject(new Error('refused'));
    });
  });
  return { provider, text: document.getText('content') };
}
