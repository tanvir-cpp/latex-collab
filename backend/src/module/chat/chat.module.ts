import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModule } from '../ai/ai.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { ProjectMember } from '../members/entities/project-member.entity.js';
import { MembersModule } from '../members/members.module.js';
import { UsersModule } from '../users/users.module.js';
import { ChatAssistantService } from './chat-assistant.service.js';
import { ChatController } from './chat.controller.js';
import { ChatGateway } from './chat.gateway.js';
import { ChatService } from './chat.service.js';
import { ChatMessage } from './entities/chat-message.entity.js';
import { ChatRead } from './entities/chat-read.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatMessage, ChatRead, ProjectMember]),
    AiModule,
    AuthModule,
    MembersModule,
    UsersModule,
  ],
  controllers: [ChatController],
  providers: [ChatAssistantService, ChatGateway, ChatService],
  exports: [ChatService],
})
export class ChatModule {}
