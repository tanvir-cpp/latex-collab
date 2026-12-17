import { AiMessage } from '../module/ai/entities/ai-message.entity.js';
import { ChatMessage } from '../module/chat/entities/chat-message.entity.js';
import { ChatRead } from '../module/chat/entities/chat-read.entity.js';
import { Comment } from '../module/comments/entities/comment.entity.js';
import { ProjectFile } from '../module/files/entities/project-file.entity.js';
import { ProjectMember } from '../module/members/entities/project-member.entity.js';
import { Project } from '../module/projects/entities/project.entity.js';
import { Review } from '../module/reviews/entities/review.entity.js';
import { User } from '../module/users/entities/user.entity.js';
import { ProjectVersion } from '../module/versions/entities/project-version.entity.js';

export const entities = [
  AiMessage,
  ChatMessage,
  ChatRead,
  Comment,
  Project,
  ProjectFile,
  ProjectMember,
  ProjectVersion,
  Review,
  User,
];
