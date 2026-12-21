import { IsOptional, IsUUID } from 'class-validator';

export class CompileBundleQueryDto {
  @IsOptional()
  @IsUUID()
  versionId?: string;
}
