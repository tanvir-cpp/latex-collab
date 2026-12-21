import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MembersModule } from '../members/members.module.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { AiMessage } from './entities/ai-message.entity.js';
import { GeminiProvider } from './providers/gemini.provider.js';
import { OpenRouterProvider } from './providers/openrouter.provider.js';

@Module({
  imports: [TypeOrmModule.forFeature([AiMessage]), MembersModule],
  controllers: [AiController],
  providers: [AiService, GeminiProvider, OpenRouterProvider],
  exports: [AiService],
})
export class AiModule {}
