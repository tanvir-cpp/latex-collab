import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { createOpenApiDocument } from './openapi.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
configureApp(app);
SwaggerModule.setup('api/docs', app, () => createOpenApiDocument(app));
await app.listen(app.get(ConfigService).getOrThrow<number>('PORT'));
