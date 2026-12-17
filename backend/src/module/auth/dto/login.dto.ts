import { IsEmail, IsString, MaxLength } from 'class-validator';
import { NormalizeEmail } from '../../../common/decorators/normalize.decorator.js';

export class LoginDto {
  @NormalizeEmail()
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @IsString()
  @MaxLength(72)
  password: string;
}
