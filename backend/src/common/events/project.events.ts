export const MEMBER_CHANGED = 'member.changed';
export const PROJECT_DELETED = 'project.deleted';

export class MemberChangedEvent {
  constructor(
    readonly projectId: string,
    readonly userId: string,
  ) {}
}

export class ProjectDeletedEvent {
  constructor(readonly projectId: string) {}
}

export const FILE_DELETED = 'file.deleted';

export class FileDeletedEvent {
  constructor(readonly fileId: string) {}
}
