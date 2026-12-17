import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createTestApp, registerUser } from './test-app.js';

describe('auth', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  it('registers, reads the current user and logs out', async () => {
    const { agent, email } = await registerUser(app, 'Ada');
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body).toEqual({
      id: expect.any(String),
      name: 'Ada',
      email,
    });
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('logs in with the right password only', async () => {
    const { email } = await registerUser(app, 'Grace');
    const server = app.getHttpServer();
    await request(server)
      .post('/api/auth/login')
      .send({ email, password: 'password123' })
      .expect(200);
    const wrong = await request(server)
      .post('/api/auth/login')
      .send({ email, password: 'wrong-password' })
      .expect(401);
    expect(wrong.body).toEqual({
      statusCode: 401,
      message: 'Wrong email or password',
    });
  });

  it('refuses a second account with the same email', async () => {
    const { email } = await registerUser(app, 'Alan');
    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Other', email, password: 'password123' })
      .expect(409);
  });

  it('explains invalid input', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: '', email: 'nope', password: 'short' })
      .expect(400);
    expect(response.body).toMatchObject({
      message: expect.any(String),
      details: expect.any(Array),
    });
  });
});
