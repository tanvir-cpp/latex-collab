import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  NormalizeEmail,
  Trim,
} from '../../../common/decorators/normalize.decorator.js';

export class RegisterDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Enter your name' })
  @MaxLength(80)
  name: string;

  @NormalizeEmail()
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'Use at least 8 characters for the password' })
  @MaxLength(72)
  password: string;
}
