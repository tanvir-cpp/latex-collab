import { Injectable, UnauthorizedException } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import { UsersService } from '../users/users.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

const HASH_ROUNDS = 10;
const UNKNOWN_USER_HASH = await hash('unknown-user', HASH_ROUNDS);

export const hashPassword = (password: string) => hash(password, HASH_ROUNDS);

@Injectable()
export class AuthService {
  constructor(private readonly users: UsersService) {}

  async register({ email, name, password }: RegisterDto) {
    return this.users.create(email, name, await hashPassword(password));
  }

  async login({ email, password }: LoginDto) {
    const user = await this.users.findWithPassword(email);
    const matches = await compare(
      password,
      user?.passwordHash ?? UNKNOWN_USER_HASH,
    );
    if (!user || !matches) {
      throw new UnauthorizedException('Wrong email or password');
    }
    return user;
  }

  async currentUser(id: string) {
    const user = await this.users.findById(id);
    if (!user) {
      throw new UnauthorizedException('Please log in to continue');
    }
    return user;
  }
}
