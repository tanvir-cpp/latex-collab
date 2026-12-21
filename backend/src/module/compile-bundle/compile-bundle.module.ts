import { Module } from '@nestjs/common';
import { CollabModule } from '../collab/collab.module.js';
import { FilesModule } from '../files/files.module.js';
import { MembersModule } from '../members/members.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { CompileBundleController } from './compile-bundle.controller.js';
import { CompileBundleService } from './compile-bundle.service.js';

@Module({
  imports: [CollabModule, FilesModule, MembersModule, ProjectsModule],
  controllers: [CompileBundleController],
  providers: [CompileBundleService],
})
export class CompileBundleModule {}
