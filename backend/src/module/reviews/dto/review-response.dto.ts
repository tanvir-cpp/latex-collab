import { ReviewDecision, type Review } from '../entities/review.entity.js';

export class ReviewResponseDto {
  id: string;
  versionId: string;
  versionName: string;
  submittedByName: string | null;
  reviewerName: string | null;
  decision: ReviewDecision;
  note: string;
  createdAt: Date;
  decidedAt: Date | null;

  static from(review: Review): ReviewResponseDto {
    return {
      id: review.id,
      versionId: review.versionId,
      versionName: review.version.name,
      submittedByName: review.submittedBy?.name ?? null,
      reviewerName: review.reviewer?.name ?? null,
      decision: review.decision,
      note: review.note,
      createdAt: review.createdAt,
      decidedAt: review.decidedAt,
    };
  }
}
