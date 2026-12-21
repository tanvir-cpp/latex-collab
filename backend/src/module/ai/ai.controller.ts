import {
  Body,
  Controller,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  type AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { ProjectRoles } from '../../common/decorators/project-roles.decorator.js';
import { WRITE_ROLES } from '../../common/enums/project-role.enum.js';
import { ProjectRoleGuard } from '../../common/guards/project-role.guard.js';
import { AiService } from './ai.service.js';
import { AiRequestDto } from './dto/ai-request.dto.js';
import { AiResponseDto } from './dto/ai-response.dto.js';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @ProjectRoles(...WRITE_ROLES)
  @HttpCode(200)
  @Post()
  ask(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser,
    @Body() body: AiRequestDto,
  ): Promise<AiResponseDto> {
    return this.ai.ask({
      projectId,
      userId: user.id,
      action: body.action,
      text: body.text,
      detail: body.detail,
    });
  }
}
