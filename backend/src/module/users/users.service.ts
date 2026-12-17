import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../../common/filters/all-exceptions.filter.js';
import { User } from './entities/user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async create(email: string, name: string, passwordHash: string) {
    try {
      const { id } = await this.users.save(
        this.users.create({ email, name, passwordHash }),
      );
      return await this.users.findOneByOrFail({ id });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('This email is already registered');
      }
      throw error;
    }
  }

  findById(id: string) {
    return this.users.findOneBy({ id });
  }

  findByEmail(email: string) {
    return this.users.findOneBy({ email });
  }

  findWithPassword(email: string) {
    return this.users.findOne({
      where: { email },
      select: { id: true, email: true, name: true, passwordHash: true },
    });
  }
}
