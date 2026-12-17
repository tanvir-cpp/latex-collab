import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { createOpenApiDocument } from './openapi.js';

const app = await NestFactory.create(AppModule, {
  preview: true,
  logger: ['error'],
});
app.setGlobalPrefix('api');
writeFileSync('openapi.json', JSON.stringify(createOpenApiDocument(app)));
await app.close();
