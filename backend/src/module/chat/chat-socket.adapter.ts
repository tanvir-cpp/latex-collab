import type { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { ServerOptions } from 'socket.io';

export class ChatSocketAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly allowedOrigin: string,
  ) {
    super(app);
  }

  override createIOServer(port: number | undefined, options?: ServerOptions) {
    return super.createIOServer(
      port,
      Object.assign({}, options, {
        cors: { origin: this.allowedOrigin.replace(/\/+$/, '') },
        destroyUpgrade: false,
      }),
    );
  }
}
