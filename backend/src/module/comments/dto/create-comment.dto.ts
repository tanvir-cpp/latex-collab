import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Trim } from '../../../common/decorators/normalize.decorator.js';

const isPresent = (_object: object, value: unknown) =>
  value !== undefined && value !== null;

export class CreateCommentDto {
  @IsUUID()
  fileId: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Write a comment first' })
  @MaxLength(2000)
  body: string;

  @ValidateIf(isPresent)
  @IsUUID()
  parentId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  quote?: string;

  @ValidateIf(isPresent)
  @IsString()
  @MaxLength(500)
  anchorStart?: string;

  @ValidateIf(isPresent)
  @IsString()
  @MaxLength(500)
  anchorEnd?: string;
}
