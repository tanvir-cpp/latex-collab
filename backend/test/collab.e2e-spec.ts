import { EventEmitter2 } from '@nestjs/event-emitter';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { ProjectRole } from '../src/common/enums/project-role.enum.js';
import { ProjectFile } from '../src/module/files/entities/project-file.entity.js';
import { ProjectMember } from '../src/module/members/entities/project-member.entity.js';
import {
  MEMBER_CHANGED,
  MemberChangedEvent,
} from '../src/common/events/project.events.js';
import { CollabService } from '../src/module/collab/collab.service.js';
import { openFile } from './collab-client.js';
import { createTestApp, registerUser } from './test-app.js';

type TestUser = Awaited<ReturnType<typeof registerUser>>;

describe('live editing', () => {
  let app: NestExpressApplication;
  let owner: TestUser;
  let projectId: string;
  let fileId: string;

  beforeAll(async () => {
    app = await createTestApp();
    owner = await registerUser(app, 'Owner');
    const project = await owner.agent
      .post('/api/projects')
      .send({ title: 'Live' });
    projectId = project.body.id;
    const files = await owner.agent.get(`/api/projects/${projectId}/files`);
    fileId = files.body[0].id;
  });

  afterAll(() => app.close());

  async function addMember(role: ProjectRole) {
    const user = await registerUser(app, role);
    await app
      .get<Repository<ProjectMember>>(getRepositoryToken(ProjectMember))
      .insert({ projectId, userId: user.id, role });
    return user;
  }

  function savedContent() {
    return app
      .get<Repository<ProjectFile>>(getRepositoryToken(ProjectFile))
      .findOneByOrFail({ id: fileId })
      .then((file) => file.content);
  }

  it('shares typing between two editors and saves it', async () => {
    const editor = await addMember(ProjectRole.Editor);
    const first = await openFile(app, owner.agent, fileId);
    const second = await openFile(app, editor.agent, fileId);
    expect(second.text.toString()).toBe(first.text.toString());

    first.text.insert(0, '% from owner\n');
    await vi.waitFor(() =>
      expect(second.text.toString()).toContain('% from owner'),
    );
    second.text.insert(0, '% from editor\n');
    await vi.waitFor(() =>
      expect(first.text.toString()).toContain('% from editor'),
    );

    first.provider.destroy();
    second.provider.destroy();
    await vi.waitFor(
      async () => {
        const content = await savedContent();
        expect(content).toContain('% from owner');
        expect(content).toContain('% from editor');
      },
      { timeout: 5000 },
    );
  });

  it('does not duplicate text when a file is opened again', async () => {
    const before = await savedContent();
    const { provider, text } = await openFile(app, owner.agent, fileId);
    expect(text.toString()).toBe(before);
    provider.destroy();
  });

  it('ignores edits from viewers', async () => {
    const viewer = await addMember(ProjectRole.Viewer);
    const watching = await openFile(app, owner.agent, fileId);
    const readOnly = await openFile(app, viewer.agent, fileId);
    readOnly.text.insert(0, 'SHOULD NOT APPEAR');
    watching.text.insert(0, '% marker\n');
    await vi.waitFor(() =>
      expect(readOnly.text.toString()).toContain('% marker'),
    );
    expect(watching.text.toString()).not.toContain('SHOULD NOT APPEAR');
    readOnly.provider.destroy();
    watching.provider.destroy();
  });

  it('refuses people outside the project', async () => {
    const stranger = await registerUser(app, 'Stranger');
    await expect(openFile(app, stranger.agent, fileId)).rejects.toThrow(
      'refused',
    );
  });

  it('saves open files straight away when asked', async () => {
    const { provider, text } = await openFile(app, owner.agent, fileId);
    const watching = await openFile(app, owner.agent, fileId);
    text.insert(0, '% flushed\n');
    await vi.waitFor(() =>
      expect(watching.text.toString()).toContain('% flushed'),
    );
    await app.get(CollabService).flushProject(projectId);
    expect(await savedContent()).toContain('% flushed');
    provider.destroy();
    watching.provider.destroy();
  });

  it('cuts off a member who is removed while editing', async () => {
    const editor = await addMember(ProjectRole.Editor);
    const { provider } = await openFile(app, editor.agent, fileId);
    const closed = new Promise((resolve) => provider.on('close', resolve));
    const refused = new Promise((resolve) => {
      provider.on('authenticationFailed', resolve);
    });
    await app
      .get<Repository<ProjectMember>>(getRepositoryToken(ProjectMember))
      .delete({ projectId, userId: editor.id });
    app
      .get(EventEmitter2)
      .emit(MEMBER_CHANGED, new MemberChangedEvent(projectId, editor.id));
    await closed;
    await provider.authenticate();
    await refused;
    provider.destroy();
  });
});
