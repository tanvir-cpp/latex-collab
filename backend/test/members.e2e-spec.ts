import type { NestExpressApplication } from '@nestjs/platform-express';
import { createTestApp, registerUser } from './test-app.js';

describe('members', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  async function createProject() {
    const owner = await registerUser(app, 'Owner');
    const { body } = await owner.agent
      .post('/api/projects')
      .send({ title: 'Shared' });
    return { owner, base: `/api/projects/${body.id}` };
  }

  it('shares a project by email and lets the new member see it', async () => {
    const { owner, base } = await createProject();
    const friend = await registerUser(app, 'Friend');
    await friend.agent.get(base).expect(403);

    const added = await owner.agent
      .post(`${base}/members`)
      .send({ email: friend.email.toUpperCase(), role: 'viewer' })
      .expect(201);
    expect(added.body).toMatchObject({ name: 'Friend', role: 'viewer' });

    const project = await friend.agent.get(base).expect(200);
    expect(project.body.role).toBe('viewer');
    const list = await friend.agent.get(`${base}/members`).expect(200);
    expect(list.body.map((member: { role: string }) => member.role)).toEqual([
      'owner',
      'viewer',
    ]);
  });

  it('explains when nobody has that email or the person is already in', async () => {
    const { owner, base } = await createProject();
    const friend = await registerUser(app, 'Friend');
    await owner.agent
      .post(`${base}/members`)
      .send({ email: 'nobody@example.com', role: 'editor' })
      .expect(404);
    await owner.agent
      .post(`${base}/members`)
      .send({ email: friend.email, role: 'editor' })
      .expect(201);
    await owner.agent
      .post(`${base}/members`)
      .send({ email: friend.email, role: 'editor' })
      .expect(409);
  });

  it('changes a role and takes access away', async () => {
    const { owner, base } = await createProject();
    const friend = await registerUser(app, 'Friend');
    const { body } = await owner.agent
      .post(`${base}/members`)
      .send({ email: friend.email, role: 'viewer' });

    await friend.agent.patch(base).send({ title: 'Mine now' }).expect(403);
    await owner.agent
      .patch(`${base}/members/${body.id}`)
      .send({ role: 'editor' })
      .expect(200);
    await friend.agent.patch(base).send({ title: 'Edited' }).expect(200);

    await owner.agent.delete(`${base}/members/${body.id}`).expect(204);
    await friend.agent.get(base).expect(403);
  });

  it('keeps sharing for the owner and protects the owner', async () => {
    const { owner, base } = await createProject();
    const friend = await registerUser(app, 'Friend');
    const stranger = await registerUser(app, 'Stranger');
    const { body } = await owner.agent
      .post(`${base}/members`)
      .send({ email: friend.email, role: 'editor' });
    const members = await owner.agent.get(`${base}/members`);
    const ownerRow = members.body.find(
      (member: { role: string }) => member.role === 'owner',
    );

    await friend.agent
      .post(`${base}/members`)
      .send({ email: stranger.email, role: 'viewer' })
      .expect(403);
    await owner.agent
      .post(`${base}/members`)
      .send({ email: stranger.email, role: 'owner' })
      .expect(400);
    await owner.agent.delete(`${base}/members/${ownerRow.id}`).expect(400);
    await friend.agent.delete(`${base}/members/${ownerRow.id}`).expect(403);
    await friend.agent.delete(`${base}/members/${body.id}`).expect(204);
    await friend.agent.get(base).expect(403);
  });
});
