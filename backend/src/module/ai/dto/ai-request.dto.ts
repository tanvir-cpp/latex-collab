import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { AiAction } from '../entities/ai-message.entity.js';

export const EDITOR_ACTIONS = [
  AiAction.FixError,
  AiAction.TextToLatex,
  AiAction.Improve,
];

export class AiRequestDto {
  @IsIn(EDITOR_ACTIONS, {
    message: 'Choose fix_error, text_to_latex or improve',
  })
  action: AiAction;

  @IsString()
  @IsNotEmpty({ message: 'There is no text to work on' })
  @MaxLength(8000)
  text: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  detail?: string;
}
