import { IsNotEmpty, IsString, MaxLength, ValidateIf } from 'class-validator';
import { Trim } from '../../../common/decorators/normalize.decorator.js';

const isPresent = (_object: object, value: unknown) => value !== undefined;

export class UpdateProjectDto {
  @Trim()
  @ValidateIf(isPresent)
  @IsString()
  @IsNotEmpty({ message: 'Give the project a title' })
  @MaxLength(120)
  title?: string;

  @ValidateIf(isPresent)
  @IsString()
  @MaxLength(200)
  mainFile?: string;
}
