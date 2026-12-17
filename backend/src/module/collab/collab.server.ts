import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import {
  Injectable,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { type WebSocket, WebSocketServer } from 'ws';
import { CollabService } from './collab.service.js';

const COLLAB_PATH = '/collab';
const SERVER_SHUTDOWN = 1012;
const MAX_MESSAGE_BYTES = 5 * 1024 * 1024;

@Injectable()
export class CollabServer implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly sockets = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_MESSAGE_BYTES,
  });

  constructor(
    private readonly adapterHost: HttpAdapterHost,
    private readonly collab: CollabService,
  ) {}

  onApplicationBootstrap() {
    const server = this.adapterHost.httpAdapter.getHttpServer() as Server;
    server.on('upgrade', (request, socket, head) => {
      if (toUrl(request).pathname === COLLAB_PATH) {
        this.acceptConnection(request, socket, head);
      } else {
        socket.destroy();
      }
    });
  }

  async onModuleDestroy() {
    this.sockets.close();
    await this.collab.close();
    for (const socket of this.sockets.clients) {
      socket.close(SERVER_SHUTDOWN);
    }
  }

  private acceptConnection(
    request: IncomingMessage,
    socket: Duplex,
    head: Buffer,
  ) {
    this.sockets.handleUpgrade(request, socket, head, (webSocket) => {
      this.connect(webSocket, new Request(toUrl(request)));
    });
  }

  private connect(webSocket: WebSocket, request: Request) {
    const connection = this.collab.connect(webSocket, request);
    webSocket.on('message', (data: Buffer) => {
      connection.handleMessage(new Uint8Array(data));
    });
    webSocket.on('pong', () => connection.touch());
    webSocket.on('close', (code, reason) => {
      connection.handleClose({ code, reason: reason.toString() });
    });
    webSocket.on('error', () => webSocket.terminate());
  }
}

function toUrl(request: IncomingMessage) {
  return new URL(request.url ?? '/', 'http://localhost');
}
