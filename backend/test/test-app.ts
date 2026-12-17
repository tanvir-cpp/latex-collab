import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';

export type Agent = ReturnType<typeof request.agent>;

export async function createTestApp() {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.listen(0);
  return app;
}

export async function registerUser(app: NestExpressApplication, name: string) {
  const agent = request.agent(app.getHttpServer());
  const email = `${name}-${crypto.randomUUID()}@example.com`.toLowerCase();
  const response = await agent
    .post('/api/auth/register')
    .send({ name, email, password: 'password123' })
    .expect(201);
  const { id } = response.body as { id: string };
  return { agent, email, id };
}
