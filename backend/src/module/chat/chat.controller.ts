import {
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  type AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { ProjectRoleGuard } from '../../common/guards/project-role.guard.js';
import { ChatService } from './chat.service.js';
import { ChatHistoryQueryDto } from './dto/chat-history-query.dto.js';
import { ChatMessageDto } from './dto/chat-message.dto.js';
import { UnreadResponseDto } from './dto/unread-response.dto.js';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get('messages')
  history(
    @Param('projectId') projectId: string,
    @Query() { before, limit }: ChatHistoryQueryDto,
  ): Promise<ChatMessageDto[]> {
    return this.chat.history(projectId, before, limit);
  }

  @Get('unread')
  async unread(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<UnreadResponseDto> {
    return { count: await this.chat.unreadCount(projectId, user.id) };
  }

  @HttpCode(204)
  @Post('read')
  markRead(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.chat.markRead(projectId, user.id);
  }
}
