import type { NestExpressApplication } from '@nestjs/platform-express';
import { createTestApp, registerUser } from './test-app.js';

describe('projects', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  it('creates, renames and deletes a project', async () => {
    const { agent } = await registerUser(app, 'Owner');
    const created = await agent
      .post('/api/projects')
      .send({ title: '  Thesis  ' })
      .expect(201);
    expect(created.body).toMatchObject({
      title: 'Thesis',
      role: 'owner',
      status: 'draft',
      ownerName: 'Owner',
    });

    const path = `/api/projects/${created.body.id}`;
    const renamed = await agent.patch(path).send({ title: 'Book' }).expect(200);
    expect(renamed.body.title).toBe('Book');

    const list = await agent.get('/api/projects').expect(200);
    expect(list.body).toHaveLength(1);

    await agent.delete(path).expect(204);
    await agent.get(path).expect(403);
  });

  it('hides projects from people who are not members', async () => {
    const owner = await registerUser(app, 'Owner');
    const stranger = await registerUser(app, 'Stranger');
    const { body } = await owner.agent
      .post('/api/projects')
      .send({ title: 'Private' });
    await stranger.agent.get(`/api/projects/${body.id}`).expect(403);
    await stranger.agent.delete(`/api/projects/${body.id}`).expect(403);
    const list = await stranger.agent.get('/api/projects').expect(200);
    expect(list.body).toEqual([]);
  });

  it('only accepts an existing .tex file as the main file', async () => {
    const { agent } = await registerUser(app, 'Owner');
    const { body } = await agent.post('/api/projects').send({ title: 'Paper' });
    await agent
      .patch(`/api/projects/${body.id}`)
      .send({ mainFile: 'missing.tex' })
      .expect(400);
  });
});
