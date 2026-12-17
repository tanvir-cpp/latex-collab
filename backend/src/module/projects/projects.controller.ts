import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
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
  ProjectRole,
  WRITE_ROLES,
} from '../../common/enums/project-role.enum.js';
import { ProjectRoleGuard } from '../../common/guards/project-role.guard.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { ProjectResponseDto } from './dto/project-response.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  async findAll(@CurrentUser() user: AuthUser): Promise<ProjectResponseDto[]> {
    const memberships = await this.projects.findForUser(user.id);
    return memberships.map(({ project, role }) =>
      ProjectResponseDto.from(project, role),
    );
  }

  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateProjectDto,
  ): Promise<ProjectResponseDto> {
    const project = await this.projects.create(body.title, user.id);
    return ProjectResponseDto.from(project, ProjectRole.Owner);
  }

  @UseGuards(ProjectRoleGuard)
  @Get(':projectId')
  async findOne(
    @Param('projectId') projectId: string,
    @CurrentRole() role: ProjectRole,
  ): Promise<ProjectResponseDto> {
    return ProjectResponseDto.from(
      await this.projects.findOne(projectId),
      role,
    );
  }

  @UseGuards(ProjectRoleGuard)
  @ProjectRoles(...WRITE_ROLES)
  @Patch(':projectId')
  async update(
    @Param('projectId') projectId: string,
    @CurrentRole() role: ProjectRole,
    @Body() body: UpdateProjectDto,
  ): Promise<ProjectResponseDto> {
    return ProjectResponseDto.from(
      await this.projects.update(projectId, body),
      role,
    );
  }

  @UseGuards(ProjectRoleGuard)
  @ProjectRoles(ProjectRole.Owner)
  @HttpCode(204)
  @Delete(':projectId')
  remove(@Param('projectId') projectId: string): Promise<void> {
    return this.projects.remove(projectId);
  }
}
