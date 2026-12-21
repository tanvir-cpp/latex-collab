import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ProjectRoleGuard } from '../../common/guards/project-role.guard.js';
import { CompileBundleService } from './compile-bundle.service.js';
import { CompileBundleDto } from './dto/compile-bundle.dto.js';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/compile-bundle')
export class CompileBundleController {
  constructor(private readonly bundles: CompileBundleService) {}

  @Get()
  current(@Param('projectId') projectId: string): Promise<CompileBundleDto> {
    return this.bundles.current(projectId);
  }
}
