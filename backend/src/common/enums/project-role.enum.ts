export enum ProjectRole {
  Owner = 'owner',
  Editor = 'editor',
  Reviewer = 'reviewer',
  Viewer = 'viewer',
}

export const WRITE_ROLES = [ProjectRole.Owner, ProjectRole.Editor];
export const REVIEW_ROLES = [ProjectRole.Owner, ProjectRole.Reviewer];
export const COMMENT_ROLES = [
  ProjectRole.Owner,
  ProjectRole.Editor,
  ProjectRole.Reviewer,
];
