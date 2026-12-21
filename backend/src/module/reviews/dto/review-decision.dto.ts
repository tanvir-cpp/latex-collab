import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../../common/decorators/normalize.decorator.js';
import { ReviewDecision } from '../entities/review.entity.js';

export const FINAL_DECISIONS = [
  ReviewDecision.Approved,
  ReviewDecision.ChangesRequested,
];

export class ReviewDecisionDto {
  @IsIn(FINAL_DECISIONS, { message: 'Choose approved or changes_requested' })
  decision: ReviewDecision;

  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;
}
