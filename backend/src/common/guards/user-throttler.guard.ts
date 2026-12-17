import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { AuthRequest } from '../decorators/current-user.decorator.js';

@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  protected getTracker(request: Partial<AuthRequest>): Promise<string> {
    return Promise.resolve(request.user?.id ?? request.ip ?? 'unknown');
  }
}
