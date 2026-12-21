import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ProjectRoleGuard } from '../../common/guards/project-role.guard.js';
import { CompileBundleService } from './compile-bundle.service.js';
import { CompileBundleQueryDto } from './dto/compile-bundle-query.dto.js';
import { CompileBundleDto } from './dto/compile-bundle.dto.js';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/compile-bundle')
export class CompileBundleController {
  constructor(private readonly bundles: CompileBundleService) {}

  @Get()
  current(
    @Param('projectId') projectId: string,
    @Query() { versionId }: CompileBundleQueryDto,
  ): Promise<CompileBundleDto> {
    return versionId
      ? this.bundles.ofVersion(projectId, versionId)
      : this.bundles.current(projectId);
  }
}
