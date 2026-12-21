import type { Comment } from '../entities/comment.entity.js';

export class CommentResponseDto {
  id: string;
  fileId: string;
  filePath: string;
  parentId: string | null;
  authorId: string;
  authorName: string;
  body: string;
  quote: string;
  anchorStart: string | null;
  anchorEnd: string | null;
  resolved: boolean;
  createdAt: Date;

  static from(comment: Comment): CommentResponseDto {
    return {
      id: comment.id,
      fileId: comment.fileId,
      filePath: comment.file.path,
      parentId: comment.parentId,
      authorId: comment.authorId,
      authorName: comment.author.name,
      body: comment.body,
      quote: comment.quote,
      anchorStart: comment.anchorStart,
      anchorEnd: comment.anchorEnd,
      resolved: comment.resolved,
      createdAt: comment.createdAt,
    };
  }
}
