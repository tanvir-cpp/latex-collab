import { JwtService } from '@nestjs/jwt';
import { TokenService } from './token.service.js';

describe('TokenService', () => {
  const tokens = new TokenService(
    new JwtService({ secret: 'a-test-secret-that-is-long-enough' }),
  );

  it('accepts a session token for a session', async () => {
    const token = await tokens.signSession('user-1');
    expect(await tokens.verifySession(token)).toBe('user-1');
  });

  it('rejects a socket token used as a session', async () => {
    const token = await tokens.signSocket('user-1');
    expect(await tokens.verifySession(token)).toBeNull();
    expect(await tokens.verifySocket(token)).toBe('user-1');
  });

  it('rejects missing and broken tokens', async () => {
    expect(await tokens.verifySession(undefined)).toBeNull();
    expect(await tokens.verifySession('broken')).toBeNull();
  });
});
