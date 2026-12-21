import { plainToInstance } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  validateSync,
} from 'class-validator';

export class Environment {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  @IsOptional()
  @IsString()
  DATABASE_DIRECT_URL?: string;

  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  @IsInt()
  PORT: number = 4000;

  @IsString()
  FRONTEND_URL: string = 'http://localhost:3000';

  @IsString()
  UPLOAD_DIR: string = 'uploads';

  @IsOptional()
  @IsString()
  GEMINI_API_KEY?: string;

  @IsOptional()
  @IsString()
  GEMINI_MODEL?: string;

  @IsOptional()
  @IsString()
  GEMINI_BASE_URL?: string;

  @IsOptional()
  @IsString()
  OPENROUTER_API_KEY?: string;

  @IsOptional()
  @IsString()
  OPENROUTER_BASE_URL?: string;

  @IsOptional()
  @IsString()
  OPENROUTER_MODEL?: string;
}

export function validateEnvironment(values: Record<string, unknown>) {
  const environment = plainToInstance(Environment, values, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });
  const errors = validateSync(environment);
  if (errors.length > 0) {
    const problems = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );
    throw new Error(`Invalid environment: ${problems.join(', ')}`);
  }
  return environment;
}
