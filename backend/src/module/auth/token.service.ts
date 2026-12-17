import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

type TokenPurpose = 'session' | 'socket';

interface TokenPayload {
  sub: string;
  purpose: TokenPurpose;
}

export const SESSION_SECONDS = 7 * 24 * 60 * 60;
const SOCKET_TOKEN_SECONDS = 60;

@Injectable()
export class TokenService {
  constructor(private readonly jwt: JwtService) {}

  signSession(userId: string) {
    return this.sign(userId, 'session', SESSION_SECONDS);
  }

  signSocket(userId: string) {
    return this.sign(userId, 'socket', SOCKET_TOKEN_SECONDS);
  }

  verifySession(token: string | undefined) {
    return this.verify(token, 'session');
  }

  verifySocket(token: string | undefined) {
    return this.verify(token, 'socket');
  }

  private sign(userId: string, purpose: TokenPurpose, expiresIn: number) {
    return this.jwt.signAsync({ sub: userId, purpose }, { expiresIn });
  }

  private async verify(token: string | undefined, purpose: TokenPurpose) {
    if (!token) {
      return null;
    }
    try {
      const payload = await this.jwt.verifyAsync<TokenPayload>(token);
      return payload.purpose === purpose ? payload.sub : null;
    } catch {
      return null;
    }
  }
}
