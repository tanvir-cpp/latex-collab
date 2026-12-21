import { IsBoolean } from 'class-validator';

export class ResolveCommentDto {
  @IsBoolean()
  resolved: boolean;
}
