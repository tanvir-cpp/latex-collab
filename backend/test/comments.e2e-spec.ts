import type { NestExpressApplication } from '@nestjs/platform-express';
import { createTestApp, registerUser } from './test-app.js';

describe('comments', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  async function createProject() {
    const owner = await registerUser(app, 'Student');
    const reviewer = await registerUser(app, 'Supervisor');
    const viewer = await registerUser(app, 'Viewer');
    const { body } = await owner.agent
      .post('/api/projects')
      .send({ title: 'Reviewed' });
    const base = `/api/projects/${body.id}`;
    for (const [user, role] of [
      [reviewer, 'reviewer'],
      [viewer, 'viewer'],
    ] as const) {
      await owner.agent
        .post(`${base}/members`)
        .send({ email: user.email, role });
    }
    const files = await owner.agent.get(`${base}/files`);
    return {
      owner,
      reviewer,
      viewer,
      base,
      fileId: files.body[0].id as string,
    };
  }

  it('lets a reviewer comment on a passage and the student reply', async () => {
    const { owner, reviewer, base, fileId } = await createProject();
    const thread = await reviewer.agent
      .post(`${base}/comments`)
      .send({
        fileId,
        body: 'Explain this step.',
        quote: 'Start writing here.',
        anchorStart: '{"item":{"client":1,"clock":2}}',
        anchorEnd: '{"item":{"client":1,"clock":9}}',
      })
      .expect(201);
    expect(thread.body).toMatchObject({
      authorName: 'Supervisor',
      filePath: 'main.tex',
      resolved: false,
      parentId: null,
    });

    const reply = await owner.agent
      .post(`${base}/comments`)
      .send({ fileId, body: 'Added a sentence.', parentId: thread.body.id })
      .expect(201);
    expect(reply.body.parentId).toBe(thread.body.id);
    await owner.agent
      .post(`${base}/comments`)
      .send({ fileId, body: 'Nested', parentId: reply.body.id })
      .expect(400);

    const list = await owner.agent.get(`${base}/comments`).expect(200);
    expect(list.body).toHaveLength(2);
  });

  it('resolves and reopens a thread', async () => {
    const { owner, reviewer, base, fileId } = await createProject();
    const thread = await reviewer.agent
      .post(`${base}/comments`)
      .send({ fileId, body: 'Typo' });
    const resolved = await owner.agent
      .patch(`${base}/comments/${thread.body.id}`)
      .send({ resolved: true })
      .expect(200);
    expect(resolved.body.resolved).toBe(true);
    const reopened = await owner.agent
      .patch(`${base}/comments/${thread.body.id}`)
      .send({ resolved: false })
      .expect(200);
    expect(reopened.body.resolved).toBe(false);
  });

  it('keeps viewers and strangers from commenting', async () => {
    const { reviewer, viewer, base, fileId } = await createProject();
    const stranger = await registerUser(app, 'Stranger');
    await viewer.agent
      .post(`${base}/comments`)
      .send({ fileId, body: 'Can I?' })
      .expect(403);
    await stranger.agent.get(`${base}/comments`).expect(403);
    const read = await viewer.agent.get(`${base}/comments`).expect(200);
    expect(read.body).toEqual([]);
    await reviewer.agent
      .post(`${base}/comments`)
      .send({ fileId, body: '   ' })
      .expect(400);
  });

  it('only accepts comments on text files of the same project', async () => {
    const { reviewer, base } = await createProject();
    const other = await createProject();
    await reviewer.agent
      .post(`${base}/comments`)
      .send({ fileId: other.fileId, body: 'Wrong project' })
      .expect(400);
    await reviewer.agent
      .post(`${base}/comments`)
      .send({ fileId: 'not-a-uuid', body: 'Bad id' })
      .expect(400);
  });

  it('lets people delete their own comments, and the owner delete any', async () => {
    const { owner, reviewer, base, fileId } = await createProject();
    const first = await reviewer.agent
      .post(`${base}/comments`)
      .send({ fileId, body: 'Mine' });
    const second = await reviewer.agent
      .post(`${base}/comments`)
      .send({ fileId, body: 'Also mine' });
    await owner.agent.delete(`${base}/comments/${first.body.id}`).expect(204);
    await reviewer.agent
      .delete(`${base}/comments/${second.body.id}`)
      .expect(204);
    const mine = await owner.agent
      .post(`${base}/comments`)
      .send({ fileId, body: 'Owner note' });
    await reviewer.agent.delete(`${base}/comments/${mine.body.id}`).expect(403);
  });
});
