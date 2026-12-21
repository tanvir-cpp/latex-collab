import type { NestExpressApplication } from '@nestjs/platform-express';
import { openFile } from './collab-client.js';
import { createTestApp, registerUser } from './test-app.js';

describe('reviews', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  async function createProject() {
    const student = await registerUser(app, 'Student');
    const supervisor = await registerUser(app, 'Supervisor');
    const { body } = await student.agent
      .post('/api/projects')
      .send({ title: 'Thesis' });
    const base = `/api/projects/${body.id}`;
    await student.agent
      .post(`${base}/members`)
      .send({ email: supervisor.email, role: 'reviewer' });
    const files = await student.agent.get(`${base}/files`);
    return { student, supervisor, base, fileId: files.body[0].id as string };
  }

  const statusOf = async (
    user: { agent: Awaited<ReturnType<typeof registerUser>>['agent'] },
    base: string,
  ) => (await user.agent.get(base)).body.status as string;

  it('goes from draft to approved, and back to draft when edited', async () => {
    const { student, supervisor, base, fileId } = await createProject();
    expect(await statusOf(student, base)).toBe('draft');

    const submitted = await student.agent.post(`${base}/reviews`).expect(201);
    expect(submitted.body).toMatchObject({
      decision: 'pending',
      submittedByName: 'Student',
    });
    expect(await statusOf(supervisor, base)).toBe('submitted');

    const requested = await supervisor.agent
      .post(`${base}/reviews/decision`)
      .send({ decision: 'changes_requested', note: 'Add a conclusion.' })
      .expect(200);
    expect(requested.body).toMatchObject({
      decision: 'changes_requested',
      reviewerName: 'Supervisor',
      note: 'Add a conclusion.',
    });
    expect(await statusOf(student, base)).toBe('changes_requested');

    await student.agent.post(`${base}/reviews`).expect(201);
    await supervisor.agent
      .post(`${base}/reviews/decision`)
      .send({ decision: 'approved' })
      .expect(200);
    expect(await statusOf(student, base)).toBe('approved');

    const typing = await openFile(app, student.agent, fileId);
    const watching = await openFile(app, student.agent, fileId);
    typing.text.insert(0, '% a late change\n');
    await vi.waitFor(() =>
      expect(watching.text.toString()).toContain('late change'),
    );
    await vi.waitFor(
      async () => expect(await statusOf(student, base)).toBe('draft'),
      { timeout: 5000 },
    );
    typing.provider.destroy();
    watching.provider.destroy();

    const history = await student.agent.get(`${base}/reviews`).expect(200);
    expect(
      history.body.map((review: { decision: string }) => review.decision),
    ).toEqual(['approved', 'changes_requested']);
  });

  it('ties each review to the version that was submitted', async () => {
    const { student, base } = await createProject();
    const review = await student.agent.post(`${base}/reviews`).expect(201);
    const version = await student.agent
      .get(`${base}/versions/${review.body.versionId}`)
      .expect(200);
    expect(version.body.name).toMatch(/^Submitted for review/);
    expect(version.body.files[0].path).toBe('main.tex');
  });

  it('allows only reviewers to decide and only owners and editors to submit', async () => {
    const { student, supervisor, base } = await createProject();
    const viewer = await registerUser(app, 'Viewer');
    await student.agent
      .post(`${base}/members`)
      .send({ email: viewer.email, role: 'viewer' });

    await supervisor.agent.post(`${base}/reviews`).expect(403);
    await viewer.agent.post(`${base}/reviews`).expect(403);
    await student.agent.post(`${base}/reviews`).expect(201);
    await student.agent
      .post(`${base}/reviews/decision`)
      .send({ decision: 'approved' })
      .expect(403);
    await viewer.agent
      .post(`${base}/reviews/decision`)
      .send({ decision: 'approved' })
      .expect(403);
  });

  it('refuses steps that do not fit the current state', async () => {
    const { student, supervisor, base } = await createProject();
    await supervisor.agent
      .post(`${base}/reviews/decision`)
      .send({ decision: 'approved' })
      .expect(409);
    await student.agent.post(`${base}/reviews`).expect(201);
    await student.agent.post(`${base}/reviews`).expect(409);
    await supervisor.agent
      .post(`${base}/reviews/decision`)
      .send({ decision: 'changes_requested' })
      .expect(400);
    await supervisor.agent
      .post(`${base}/reviews/decision`)
      .send({ decision: 'pending' })
      .expect(400);
    await supervisor.agent
      .post(`${base}/reviews/decision`)
      .send({ decision: 'approved' })
      .expect(200);
    await supervisor.agent
      .post(`${base}/reviews/decision`)
      .send({ decision: 'approved' })
      .expect(409);
    await student.agent.post(`${base}/reviews`).expect(409);
  });
});
