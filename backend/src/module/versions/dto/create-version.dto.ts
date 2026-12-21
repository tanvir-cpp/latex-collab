import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../../common/decorators/normalize.decorator.js';

export class CreateVersionDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Give this version a name' })
  @MaxLength(100)
  name: string;
}
