import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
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
import { ProjectRole } from '../../common/enums/project-role.enum.js';
import { ProjectRoleGuard } from '../../common/guards/project-role.guard.js';
import { AddMemberDto } from './dto/add-member.dto.js';
import { MemberResponseDto } from './dto/member-response.dto.js';
import { UpdateMemberDto } from './dto/update-member.dto.js';
import { MembersService } from './members.service.js';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/members')
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @Get()
  async findAll(
    @Param('projectId') projectId: string,
  ): Promise<MemberResponseDto[]> {
    const members = await this.members.findAll(projectId);
    return members.map((member) => MemberResponseDto.from(member));
  }

  @ProjectRoles(ProjectRole.Owner)
  @Post()
  async add(
    @Param('projectId') projectId: string,
    @Body() body: AddMemberDto,
  ): Promise<MemberResponseDto> {
    return MemberResponseDto.from(
      await this.members.add(projectId, body.email, body.role),
    );
  }

  @ProjectRoles(ProjectRole.Owner)
  @Patch(':memberId')
  async changeRole(
    @Param('projectId') projectId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() body: UpdateMemberDto,
  ): Promise<MemberResponseDto> {
    return MemberResponseDto.from(
      await this.members.changeRole(projectId, memberId, body.role),
    );
  }

  @HttpCode(204)
  @Delete(':memberId')
  async remove(
    @Param('projectId') projectId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @CurrentUser() user: AuthUser,
    @CurrentRole() role: ProjectRole,
  ): Promise<void> {
    const member = await this.members.findOne(projectId, memberId);
    if (role !== ProjectRole.Owner && member.userId !== user.id) {
      throw new ForbiddenException('Only the owner can remove other members');
    }
    await this.members.remove(projectId, memberId);
  }
}
