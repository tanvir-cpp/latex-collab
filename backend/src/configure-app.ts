import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { ChatSocketAdapter } from './module/chat/chat-socket.adapter.js';

export function configureApp(app: NestExpressApplication) {
  app.set('trust proxy', 'loopback');
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.useBodyParser('json', { limit: '2mb' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useWebSocketAdapter(
    new ChatSocketAdapter(
      app,
      app.get(ConfigService).getOrThrow<string>('FRONTEND_URL'),
    ),
  );
  app.enableShutdownHooks();
}
