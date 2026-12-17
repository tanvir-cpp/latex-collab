import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../../common/decorators/normalize.decorator.js';

export class CreateProjectDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Give the project a title' })
  @MaxLength(120)
  title: string;
}
