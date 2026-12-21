import type { NestExpressApplication } from '@nestjs/platform-express';
import { openFile } from './collab-client.js';
import { createTestApp, registerUser } from './test-app.js';

interface FileRow {
  id: string;
  path: string;
}

describe('versions', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  async function createProject() {
    const owner = await registerUser(app, 'Owner');
    const viewer = await registerUser(app, 'Viewer');
    const { body } = await owner.agent
      .post('/api/projects')
      .send({ title: 'History' });
    const base = `/api/projects/${body.id}`;
    await owner.agent
      .post(`${base}/members`)
      .send({ email: viewer.email, role: 'viewer' });
    const files = await owner.agent.get(`${base}/files`);
    const main = files.body[0] as FileRow;
    return { owner, viewer, base, main };
  }

  it('saves a named version of everything and lists it', async () => {
    const { owner, viewer, base, main } = await createProject();
    const typing = await openFile(app, owner.agent, main.id);
    typing.text.insert(0, '% before saving\n');
    await vi.waitFor(() => expect(typing.text.toString()).toContain('before'));

    const saved = await owner.agent
      .post(`${base}/versions`)
      .send({ name: '  First draft  ' })
      .expect(201);
    expect(saved.body).toMatchObject({
      name: 'First draft',
      authorName: 'Owner',
    });

    const detail = await viewer.agent
      .get(`${base}/versions/${saved.body.id}`)
      .expect(200);
    expect(detail.body.mainFile).toBe('main.tex');
    expect(detail.body.files[0].content).toContain('% before saving');

    const list = await viewer.agent.get(`${base}/versions`).expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).not.toHaveProperty('files');
    await viewer.agent
      .post(`${base}/versions`)
      .send({ name: 'Sneaky' })
      .expect(403);
    await owner.agent.post(`${base}/versions`).send({ name: '  ' }).expect(400);
    typing.provider.destroy();
  });

  it('restores while two people are editing and both see it', async () => {
    const { owner, base, main } = await createProject();
    const first = await openFile(app, owner.agent, main.id);
    const second = await openFile(app, owner.agent, main.id);
    first.text.insert(0, '% keep me\n');
    await vi.waitFor(() =>
      expect(second.text.toString()).toContain('% keep me'),
    );
    const saved = await owner.agent
      .post(`${base}/versions`)
      .send({ name: 'Good one' });

    const original = first.text.toString();
    second.text.insert(original.length, '\n% later mistake\n');
    await vi.waitFor(() =>
      expect(first.text.toString()).toContain('later mistake'),
    );

    await owner.agent
      .post(`${base}/versions/${saved.body.id}/restore`)
      .expect(204);

    await vi.waitFor(() => {
      expect(first.text.toString()).toBe(original);
      expect(second.text.toString()).toBe(original);
    });
    const list = await owner.agent.get(`${base}/versions`).expect(200);
    expect(list.body.map((version: { name: string }) => version.name)).toEqual(
      expect.arrayContaining(['Good one', 'Before restoring “Good one”']),
    );
    first.provider.destroy();
    second.provider.destroy();
  });

  it('brings back deleted files and removes files added later', async () => {
    const { owner, base } = await createProject();
    await owner.agent
      .post(`${base}/files`)
      .send({ path: 'chapters/old.tex' })
      .expect(201);
    const saved = await owner.agent
      .post(`${base}/versions`)
      .send({ name: 'With old chapter' });

    const files = await owner.agent.get(`${base}/files`);
    const old = files.body.find(
      (file: FileRow) => file.path === 'chapters/old.tex',
    );
    await owner.agent.delete(`${base}/files/${old.id}`).expect(204);
    await owner.agent
      .post(`${base}/files`)
      .send({ path: 'chapters/new.tex' })
      .expect(201);

    await owner.agent
      .post(`${base}/versions/${saved.body.id}/restore`)
      .expect(204);
    const after = await owner.agent.get(`${base}/files`);
    expect(after.body.map((file: FileRow) => file.path)).toEqual([
      'chapters/old.tex',
      'main.tex',
    ]);
  });

  it('keeps versions private to members', async () => {
    const { owner, base } = await createProject();
    const stranger = await registerUser(app, 'Stranger');
    const saved = await owner.agent
      .post(`${base}/versions`)
      .send({ name: 'Secret' });
    await stranger.agent.get(`${base}/versions`).expect(403);
    await stranger.agent
      .post(`${base}/versions/${saved.body.id}/restore`)
      .expect(403);
  });
});
