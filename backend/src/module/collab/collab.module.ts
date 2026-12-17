import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { ProjectFile } from '../files/entities/project-file.entity.js';
import { MembersModule } from '../members/members.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { CollabServer } from './collab.server.js';
import { CollabService } from './collab.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ProjectFile]),
    AuthModule,
    MembersModule,
    ProjectsModule,
  ],
  providers: [CollabServer, CollabService],
  exports: [CollabService],
})
export class CollabModule {}
