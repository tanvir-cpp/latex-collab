import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  type AuthUser,
  CurrentRole,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { ProjectRoles } from '../../common/decorators/project-roles.decorator.js';
import {
  COMMENT_ROLES,
  ProjectRole,
} from '../../common/enums/project-role.enum.js';
import { ProjectRoleGuard } from '../../common/guards/project-role.guard.js';
import { CommentsService } from './comments.service.js';
import { CommentResponseDto } from './dto/comment-response.dto.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { ResolveCommentDto } from './dto/resolve-comment.dto.js';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/comments')
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Get()
  async findAll(
    @Param('projectId') projectId: string,
  ): Promise<CommentResponseDto[]> {
    const comments = await this.comments.findAll(projectId);
    return comments.map((comment) => CommentResponseDto.from(comment));
  }

  @ProjectRoles(...COMMENT_ROLES)
  @Post()
  async create(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser,
    @Body() body: CreateCommentDto,
  ): Promise<CommentResponseDto> {
    return CommentResponseDto.from(
      await this.comments.create(projectId, user.id, body),
    );
  }

  @ProjectRoles(...COMMENT_ROLES)
  @Patch(':commentId')
  async resolve(
    @Param('projectId') projectId: string,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @Body() body: ResolveCommentDto,
  ): Promise<CommentResponseDto> {
    return CommentResponseDto.from(
      await this.comments.setResolved(projectId, commentId, body.resolved),
    );
  }

  @ProjectRoles(...COMMENT_ROLES)
  @HttpCode(204)
  @Delete(':commentId')
  remove(
    @Param('projectId') projectId: string,
    @Param('commentId', ParseUUIDPipe) commentId: string,
    @CurrentUser() user: AuthUser,
    @CurrentRole() role: ProjectRole,
  ): Promise<void> {
    return this.comments.remove(projectId, commentId, user.id, role);
  }
}
