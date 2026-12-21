import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProjectRole } from '../../common/enums/project-role.enum.js';
import {
  FileKind,
  ProjectFile,
} from '../files/entities/project-file.entity.js';
import type { CreateCommentDto } from './dto/create-comment.dto.js';
import { Comment } from './entities/comment.entity.js';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment) private readonly comments: Repository<Comment>,
    @InjectRepository(ProjectFile)
    private readonly files: Repository<ProjectFile>,
  ) {}

  findAll(projectId: string) {
    return this.comments.find({
      where: { projectId },
      relations: { author: true, file: true },
      order: { createdAt: 'ASC' },
    });
  }

  async create(projectId: string, authorId: string, input: CreateCommentDto) {
    const { fileId, body } = input;
    if (
      !(await this.files.existsBy({
        id: fileId,
        projectId,
        kind: FileKind.Text,
      }))
    ) {
      throw new BadRequestException('Comments can only be added to text files');
    }
    const values = input.parentId
      ? await this.replyValues(projectId, fileId, input.parentId)
      : this.threadValues(input);
    const { id } = await this.comments.save(
      this.comments.create({ projectId, fileId, authorId, body, ...values }),
    );
    return this.findOne(projectId, id);
  }

  async setResolved(projectId: string, id: string, resolved: boolean) {
    const comment = await this.findOne(projectId, id);
    if (comment.parentId) {
      throw new BadRequestException('Resolve the first comment of a thread');
    }
    await this.comments.update({ id }, { resolved });
    return this.findOne(projectId, id);
  }

  async remove(
    projectId: string,
    id: string,
    userId: string,
    role: ProjectRole,
  ) {
    const comment = await this.findOne(projectId, id);
    if (comment.authorId !== userId && role !== ProjectRole.Owner) {
      throw new ForbiddenException('You can only delete your own comments');
    }
    await this.comments.delete({ id });
  }

  private async findOne(projectId: string, id: string) {
    const comment = await this.comments.findOne({
      where: { id, projectId },
      relations: { author: true, file: true },
    });
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
    return comment;
  }

  private threadValues({ quote, anchorStart, anchorEnd }: CreateCommentDto) {
    if (Boolean(anchorStart) !== Boolean(anchorEnd)) {
      throw new BadRequestException('A comment needs a start and an end');
    }
    return {
      quote: quote ?? '',
      anchorStart: anchorStart ?? null,
      anchorEnd: anchorEnd ?? null,
    };
  }

  private async replyValues(
    projectId: string,
    fileId: string,
    parentId: string,
  ) {
    const parent = await this.comments.findOneBy({ id: parentId, projectId });
    if (!parent || parent.parentId || parent.fileId !== fileId) {
      throw new BadRequestException('You can only reply to a comment thread');
    }
    return { parentId };
  }
}
