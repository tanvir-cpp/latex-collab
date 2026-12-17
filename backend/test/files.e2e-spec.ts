import type { NestExpressApplication } from '@nestjs/platform-express';
import { type Agent, createTestApp, registerUser } from './test-app.js';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

describe('files', () => {
  let app: NestExpressApplication;
  let agent: Agent;
  let base: string;

  beforeAll(async () => {
    app = await createTestApp();
    ({ agent } = await registerUser(app, 'Owner'));
    const { body } = await agent.post('/api/projects').send({ title: 'Paper' });
    base = `/api/projects/${body.id}`;
  });

  afterAll(async () => {
    await agent.delete(base);
    await app.close();
  });

  it('creates, renames and deletes a text file', async () => {
    const created = await agent
      .post(`${base}/files`)
      .send({ path: 'chapters/one.tex' })
      .expect(201);
    await agent
      .post(`${base}/files`)
      .send({ path: 'chapters/one.tex' })
      .expect(409);
    const renamed = await agent
      .patch(`${base}/files/${created.body.id}`)
      .send({ path: 'chapters/two.tex' })
      .expect(200);
    expect(renamed.body.path).toBe('chapters/two.tex');
    await agent.delete(`${base}/files/${created.body.id}`).expect(204);
    await agent.delete(`${base}/files/${created.body.id}`).expect(404);
  });

  it('refuses unsafe paths', async () => {
    await agent.post(`${base}/files`).send({ path: '../x.tex' }).expect(400);
    await agent.post(`${base}/files`).send({ path: '/x.tex' }).expect(400);
    await agent.post(`${base}/files`).send({ path: 'run.sh' }).expect(400);
  });

  it('keeps the main file in step and protects it', async () => {
    const files = await agent.get(`${base}/files`).expect(200);
    const main = files.body.find(
      (file: { path: string }) => file.path === 'main.tex',
    );
    await agent.delete(`${base}/files/${main.id}`).expect(400);
    await agent
      .patch(`${base}/files/${main.id}`)
      .send({ path: 'paper.tex' })
      .expect(200);
    const project = await agent.get(base).expect(200);
    expect(project.body.mainFile).toBe('paper.tex');
  });

  it('stores images and checks what they really are', async () => {
    const uploaded = await agent
      .post(`${base}/uploads`)
      .field('path', 'img/dot.png')
      .attach('file', PNG, 'dot.png')
      .expect(201);
    const asset = await agent.get(`/api${uploaded.body.assetUrl}`).expect(200);
    expect(asset.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(asset.body as Buffer, PNG)).toBe(0);

    await agent
      .post(`${base}/uploads`)
      .field('path', 'img/fake.png')
      .attach('file', Buffer.from('<script>'), 'fake.png')
      .expect(400);

    const stranger = await registerUser(app, 'Stranger');
    await stranger.agent.get(`/api${uploaded.body.assetUrl}`).expect(403);
  });
});
