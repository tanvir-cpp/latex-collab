import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { io, type Socket } from 'socket.io-client';
import type { Agent } from './test-app.js';

export interface Ack {
  ok: boolean;
  error?: string;
}

export async function connectChat(
  app: NestExpressApplication,
  agent: Agent,
  token?: string,
) {
  const { port } = (app.getHttpServer() as Server).address() as AddressInfo;
  const { body } = await agent.get('/api/auth/socket-token');
  const socket = io(`http://127.0.0.1:${port}/chat`, {
    auth: { token: token ?? (body as { token: string }).token },
    transports: ['websocket'],
    reconnection: false,
  });
  await new Promise<void>((resolve, reject) => {
    socket.on('connect', () => resolve());
    socket.on('connect_error', reject);
  });
  return socket;
}

export function emit(socket: Socket, event: string, payload: unknown) {
  return socket.emitWithAck(event, payload) as Promise<Ack>;
}

export function nextEvent<T>(socket: Socket, event: string) {
  return new Promise<T>((resolve) => socket.once(event, resolve));
}
