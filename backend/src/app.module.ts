import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { UserThrottlerGuard } from './common/guards/user-throttler.guard.js';
import { validateEnvironment } from './config/env.validation.js';
import { databaseOptions } from './database/database.options.js';
import { AiModule } from './module/ai/ai.module.js';
import { AuthModule } from './module/auth/auth.module.js';
import { ChatModule } from './module/chat/chat.module.js';
import { CollabModule } from './module/collab/collab.module.js';
import { CompileBundleModule } from './module/compile-bundle/compile-bundle.module.js';
import { CommentsModule } from './module/comments/comments.module.js';
import { FilesModule } from './module/files/files.module.js';
import { HealthModule } from './module/health/health.module.js';
import { MembersModule } from './module/members/members.module.js';
import { ProjectsModule } from './module/projects/projects.module.js';
import { VersionsModule } from './module/versions/versions.module.js';
import { ReviewsModule } from './module/reviews/reviews.module.js';
import { UsersModule } from './module/users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    EventEmitterModule.forRoot(),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        databaseOptions(config.getOrThrow<string>('DATABASE_URL')),
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 300 }],
      skipIf: () => process.env.NODE_ENV === 'test',
    }),
    AiModule,
    AuthModule,
    ChatModule,
    CommentsModule,
    CollabModule,
    CompileBundleModule,
    FilesModule,
    HealthModule,
    MembersModule,
    ProjectsModule,
    ReviewsModule,
    UsersModule,
    VersionsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: UserThrottlerGuard },
  ],
})
export class AppModule {}
