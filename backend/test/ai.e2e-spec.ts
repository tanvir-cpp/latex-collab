import type { NestExpressApplication } from '@nestjs/platform-express';
import { connectChat, emit } from './chat-client.js';
import { type FakeAi, startFakeAi } from './fake-ai.js';
import { createTestApp, registerUser } from './test-app.js';

const KEYS = [
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'GEMINI_BASE_URL',
  'OPENROUTER_API_KEY',
  'OPENROUTER_MODEL',
  'OPENROUTER_BASE_URL',
];

describe('ai assistant', () => {
  let app: NestExpressApplication;
  let fake: FakeAi;

  beforeAll(async () => {
    fake = await startFakeAi(
      '```latex\n\\section{Fixed}\n```\nThe brace was missing.',
    );
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await fake.close();
  });

  afterEach(() => {
    for (const key of KEYS) {
      delete process.env[key];
    }
    fake.calls.length = 0;
    fake.mode = 'ok';
  });

  function configure({ gemini = true, openRouter = true } = {}) {
    if (gemini) {
      process.env.GEMINI_API_KEY = 'gemini-secret';
      process.env.GEMINI_MODEL = 'test-gemini';
      process.env.GEMINI_BASE_URL = `${fake.url}/gemini`;
    }
    if (openRouter) {
      process.env.OPENROUTER_API_KEY = 'router-secret';
      process.env.OPENROUTER_MODEL = 'test/router';
      process.env.OPENROUTER_BASE_URL = `${fake.url}/openrouter`;
    }
  }

  async function createProject() {
    const owner = await registerUser(app, 'Owner');
    const viewer = await registerUser(app, 'Viewer');
    const { body } = await owner.agent
      .post('/api/projects')
      .send({ title: 'Help' });
    const base = `/api/projects/${body.id}`;
    await owner.agent
      .post(`${base}/members`)
      .send({ email: viewer.email, role: 'viewer' });
    return { owner, viewer, base, projectId: body.id as string };
  }

  it('answers with Gemini first and sends the error with its source', async () => {
    configure();
    const { owner, base } = await createProject();
    const response = await owner.agent
      .post(`${base}/ai`)
      .send({
        action: 'fix_error',
        text: '\\section{Broken',
        detail: 'Runaway argument?',
      })
      .expect(200);
    expect(response.body.provider).toBe('gemini');
    expect(response.body.answer).toContain('\\section{Fixed}');

    expect(fake.calls).toHaveLength(1);
    expect(fake.calls[0].path).toContain(
      '/gemini/models/test-gemini:generateContent',
    );
    expect(fake.calls[0].headers['x-goog-api-key']).toBe('gemini-secret');
    const sent = JSON.stringify(fake.calls[0].body);
    expect(sent).toContain('Runaway argument?');
    expect(sent).toContain('\\\\section{Broken');
  });

  it('falls back to OpenRouter when Gemini fails', async () => {
    configure();
    const { owner, base } = await createProject();
    fake.mode = 'fail';
    const failing = owner.agent
      .post(`${base}/ai`)
      .send({ action: 'improve', text: 'Their is a typo.' });
    await failing.expect(502);
    expect(fake.calls.map((call) => call.path.split('/')[1])).toEqual([
      'gemini',
      'openrouter',
    ]);

    fake.calls.length = 0;
    const calls = fake.calls;
    fake.mode = 'empty';
    await owner.agent
      .post(`${base}/ai`)
      .send({ action: 'improve', text: 'Another.' })
      .expect(502);
    expect(calls).toHaveLength(2);
  });

  it('uses OpenRouter alone when Gemini is not set up', async () => {
    configure({ gemini: false });
    const { owner, base } = await createProject();
    const response = await owner.agent
      .post(`${base}/ai`)
      .send({ action: 'text_to_latex', text: 'a table with two columns' })
      .expect(200);
    expect(response.body.provider).toBe('openrouter');
    expect(fake.calls[0].headers.authorization).toBe('Bearer router-secret');
    expect(fake.calls[0].body.model).toBe('test/router');
  });

  it('says so plainly when no provider is set up', async () => {
    const { owner, base } = await createProject();
    const response = await owner.agent
      .post(`${base}/ai`)
      .send({ action: 'improve', text: 'Hello' })
      .expect(503);
    expect(response.body.message).toContain('not set up');
  });

  it('refuses viewers, strangers, bad actions and huge input', async () => {
    configure();
    const { viewer, base } = await createProject();
    const stranger = await registerUser(app, 'Stranger');
    const body = { action: 'improve', text: 'Hello' };
    await viewer.agent.post(`${base}/ai`).send(body).expect(403);
    await stranger.agent.post(`${base}/ai`).send(body).expect(403);
    const { owner, base: ownBase } = await createProject();
    await owner.agent
      .post(`${ownBase}/ai`)
      .send({ action: 'chat', text: 'Hello' })
      .expect(400);
    await owner.agent
      .post(`${ownBase}/ai`)
      .send({ action: 'improve', text: 'x'.repeat(8001) })
      .expect(400);
    expect(fake.calls).toHaveLength(0);
  });

  it('limits how often one person can ask', async () => {
    configure();
    const { owner, base } = await createProject();
    const statuses: number[] = [];
    for (let index = 0; index < 12; index++) {
      const response = await owner.agent
        .post(`${base}/ai`)
        .send({ action: 'improve', text: `Text ${index}` });
      statuses.push(response.status);
    }
    expect(statuses.filter((status) => status === 200)).toHaveLength(10);
    expect(statuses.at(-1)).toBe(429);
  });

  it('answers @ai questions in the team chat for everyone', async () => {
    configure();
    const { owner, viewer, projectId } = await createProject();
    const asking = await connectChat(app, owner.agent);
    const watching = await connectChat(app, viewer.agent);
    await emit(asking, 'join', projectId);
    await emit(watching, 'join', projectId);

    const received: { body: string; fromAi: boolean }[] = [];
    watching.on('message', (message) => received.push(message));
    const reply = new Promise<{ fromAi: boolean; body: string }>((resolve) => {
      watching.on('message', (message) => {
        if (message.fromAi) {
          resolve(message);
        }
      });
    });
    await emit(asking, 'send', {
      projectId,
      body: '@ai how do I add a table?',
    });

    const answer = await reply;
    expect(answer.body).toContain('\\section{Fixed}');
    expect(received[0].body).toBe('@ai how do I add a table?');
    expect(JSON.stringify(fake.calls[0].body)).toContain(
      'how do I add a table?',
    );
    asking.close();
    watching.close();
  });

  it('tells the chat when the assistant is not available', async () => {
    const { owner, projectId } = await createProject();
    const socket = await connectChat(app, owner.agent);
    await emit(socket, 'join', projectId);
    const messages: { fromAi: boolean; body: string }[] = [];
    const answered = new Promise<void>((resolve) => {
      socket.on('message', (message) => {
        messages.push(message);
        if (message.fromAi) {
          resolve();
        }
      });
    });
    await emit(socket, 'send', { projectId, body: '@ai hello?' });
    await answered;
    expect(messages.at(-1)?.body).toContain('not set up');
    socket.close();
  });
});
