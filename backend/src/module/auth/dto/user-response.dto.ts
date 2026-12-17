import type { User } from '../../users/entities/user.entity.js';

export class UserResponseDto {
  id: string;
  name: string;
  email: string;

  static from(user: User): UserResponseDto {
    return { id: user.id, name: user.name, email: user.email };
  }
}
