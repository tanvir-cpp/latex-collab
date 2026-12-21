import type { NestExpressApplication } from '@nestjs/platform-express';
import { openFile } from './collab-client.js';
import { createTestApp, registerUser } from './test-app.js';

describe('compile bundle', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  it('includes text that was typed a moment ago', async () => {
    const { agent } = await registerUser(app, 'Owner');
    const project = await agent.post('/api/projects').send({ title: 'Paper' });
    const base = `/api/projects/${project.body.id}`;
    const files = await agent.get(`${base}/files`);
    const typing = await openFile(app, agent, files.body[0].id);
    const watching = await openFile(app, agent, files.body[0].id);
    typing.text.insert(0, '% just typed\n');
    await vi.waitFor(() =>
      expect(watching.text.toString()).toContain('% just typed'),
    );

    const bundle = await agent.get(`${base}/compile-bundle`).expect(200);
    expect(bundle.body.mainFile).toBe('main.tex');
    expect(bundle.body.files[0].content).toContain('% just typed');
    typing.provider.destroy();
    watching.provider.destroy();
  });
});
