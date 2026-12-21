import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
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
import { CreateVersionDto } from './dto/create-version.dto.js';
import { VersionDetailDto } from './dto/version-detail.dto.js';
import { VersionResponseDto } from './dto/version-response.dto.js';
import { VersionsService } from './versions.service.js';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/versions')
export class VersionsController {
  constructor(private readonly versions: VersionsService) {}

  @Get()
  async findAll(
    @Param('projectId') projectId: string,
  ): Promise<VersionResponseDto[]> {
    const versions = await this.versions.findAll(projectId);
    return versions.map((version) => VersionResponseDto.from(version));
  }

  @Get(':versionId')
  async findOne(
    @Param('projectId') projectId: string,
    @Param('versionId', ParseUUIDPipe) versionId: string,
  ): Promise<VersionDetailDto> {
    return VersionDetailDto.fromVersion(
      await this.versions.findOne(projectId, versionId),
    );
  }

  @ProjectRoles(...WRITE_ROLES)
  @Post()
  async create(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser,
    @Body() body: CreateVersionDto,
  ): Promise<VersionResponseDto> {
    return VersionResponseDto.from(
      await this.versions.create(projectId, body.name, user.id),
    );
  }

  @ProjectRoles(...WRITE_ROLES)
  @HttpCode(204)
  @Post(':versionId/restore')
  restore(
    @Param('projectId') projectId: string,
    @Param('versionId', ParseUUIDPipe) versionId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.versions.restore(projectId, versionId, user.id);
  }
}
