import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectFile } from '../files/entities/project-file.entity.js';
import { MembersModule } from '../members/members.module.js';
import { CommentsController } from './comments.controller.js';
import { CommentsService } from './comments.service.js';
import { Comment } from './entities/comment.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Comment, ProjectFile]), MembersModule],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
