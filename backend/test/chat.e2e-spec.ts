import type { NestExpressApplication } from '@nestjs/platform-express';
import { openFile } from './collab-client.js';
import { connectChat, emit, nextEvent } from './chat-client.js';
import { createTestApp, registerUser } from './test-app.js';

interface Message {
  body: string;
  authorName: string;
}

describe('chat', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  async function createProject() {
    const owner = await registerUser(app, 'Owner');
    const friend = await registerUser(app, 'Friend');
    const { body } = await owner.agent
      .post('/api/projects')
      .send({ title: 'Chatty' });
    const base = `/api/projects/${body.id}`;
    const added = await owner.agent
      .post(`${base}/members`)
      .send({ email: friend.email, role: 'viewer' });
    return {
      owner,
      friend,
      projectId: body.id as string,
      base,
      memberId: added.body.id as string,
    };
  }

  it('delivers messages to everyone in the project and keeps history', async () => {
    const { owner, friend, projectId, base } = await createProject();
    const first = await connectChat(app, owner.agent);
    const second = await connectChat(app, friend.agent);
    await emit(first, 'join', projectId);
    await emit(second, 'join', projectId);

    const received = nextEvent<Message>(second, 'message');
    expect(
      await emit(first, 'send', { projectId, body: '  Hello team  ' }),
    ).toEqual({ ok: true });
    expect(await received).toMatchObject({
      body: 'Hello team',
      authorName: 'Owner',
    });

    await emit(second, 'send', { projectId, body: 'Hi from the viewer' });
    const history = await owner.agent.get(`${base}/chat/messages`).expect(200);
    expect(history.body.map((message: Message) => message.body)).toEqual([
      'Hello team',
      'Hi from the viewer',
    ]);
    first.close();
    second.close();
  });

  it('counts unread messages from others until they are read', async () => {
    const { owner, friend, projectId, base } = await createProject();
    const socket = await connectChat(app, owner.agent);
    await emit(socket, 'join', projectId);
    await emit(socket, 'send', { projectId, body: 'one' });
    await emit(socket, 'send', { projectId, body: 'two' });

    const mine = await owner.agent.get(`${base}/chat/unread`).expect(200);
    expect(mine.body.count).toBe(0);
    const theirs = await friend.agent.get(`${base}/chat/unread`).expect(200);
    expect(theirs.body.count).toBe(2);
    await friend.agent.post(`${base}/chat/read`).expect(204);
    const after = await friend.agent.get(`${base}/chat/unread`).expect(200);
    expect(after.body.count).toBe(0);
    socket.close();
  });

  it('pages through older messages', async () => {
    const { owner, projectId, base } = await createProject();
    const socket = await connectChat(app, owner.agent);
    await emit(socket, 'join', projectId);
    for (const body of ['a', 'b', 'c']) {
      await emit(socket, 'send', { projectId, body });
    }
    const latest = await owner.agent
      .get(`${base}/chat/messages?limit=2`)
      .expect(200);
    expect(latest.body.map((message: Message) => message.body)).toEqual([
      'b',
      'c',
    ]);
    const older = await owner.agent
      .get(`${base}/chat/messages`)
      .query({ limit: 2, before: latest.body[0].createdAt })
      .expect(200);
    expect(older.body.map((message: Message) => message.body)).toEqual(['a']);
    socket.close();
  });

  it('refuses outsiders, empty and oversized messages, and bad tokens', async () => {
    const { owner, projectId, base } = await createProject();
    const stranger = await registerUser(app, 'Stranger');
    const outsider = await connectChat(app, stranger.agent);
    expect((await emit(outsider, 'join', projectId)).ok).toBe(false);
    expect(
      (await emit(outsider, 'send', { projectId, body: 'let me in' })).ok,
    ).toBe(false);
    await stranger.agent.get(`${base}/chat/messages`).expect(403);

    const socket = await connectChat(app, owner.agent);
    await emit(socket, 'join', projectId);
    expect((await emit(socket, 'send', { projectId, body: '   ' })).ok).toBe(
      false,
    );
    expect(
      (await emit(socket, 'send', { projectId, body: 'x'.repeat(2001) })).ok,
    ).toBe(false);
    expect((await emit(socket, 'send', { projectId, body: 42 })).ok).toBe(
      false,
    );
    await expect(
      connectChat(app, owner.agent, 'not-a-token'),
    ).rejects.toThrow();
    outsider.close();
    socket.close();
  });

  it('cuts off a removed member while they are connected', async () => {
    const { owner, friend, projectId, base, memberId } = await createProject();
    const ownerSocket = await connectChat(app, owner.agent);
    const friendSocket = await connectChat(app, friend.agent);
    await emit(ownerSocket, 'join', projectId);
    await emit(friendSocket, 'join', projectId);

    const removed = nextEvent<string>(friendSocket, 'removed');
    await owner.agent.delete(`${base}/members/${memberId}`).expect(204);
    expect(await removed).toBe(projectId);

    expect(
      (await emit(friendSocket, 'send', { projectId, body: 'still here?' })).ok,
    ).toBe(false);
    const messages = await owner.agent.get(`${base}/chat/messages`).expect(200);
    expect(messages.body).toEqual([]);
    ownerSocket.close();
    friendSocket.close();
  });

  it('stops people who send too many messages at once', async () => {
    const { owner, projectId } = await createProject();
    const socket = await connectChat(app, owner.agent);
    await emit(socket, 'join', projectId);
    const results = [];
    for (let index = 0; index < 22; index++) {
      results.push(
        await emit(socket, 'send', { projectId, body: `m${index}` }),
      );
    }
    expect(results.filter((result) => result.ok)).toHaveLength(20);
    expect(results.at(-1)?.error).toContain('too quickly');
    socket.close();
  });

  it('works next to live editing on the same server', async () => {
    const { owner, projectId, base } = await createProject();
    const files = await owner.agent.get(`${base}/files`);
    const editor = await openFile(app, owner.agent, files.body[0].id);
    const second = await openFile(app, owner.agent, files.body[0].id);
    const socket = await connectChat(app, owner.agent);
    await emit(socket, 'join', projectId);

    editor.text.insert(0, '% typing while chatting\n');
    expect(
      await emit(socket, 'send', { projectId, body: 'chat works' }),
    ).toEqual({ ok: true });
    await vi.waitFor(() =>
      expect(second.text.toString()).toContain('% typing while chatting'),
    );
    editor.provider.destroy();
    second.provider.destroy();
    socket.close();
  });
});
