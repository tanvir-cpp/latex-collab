import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { ProjectStatus } from '../../common/enums/project-status.enum.js';
import { ProjectsService } from '../projects/projects.service.js';
import { VersionsService } from '../versions/versions.service.js';
import { Review, ReviewDecision } from './entities/review.entity.js';

const SUBMITTABLE = [ProjectStatus.Draft, ProjectStatus.ChangesRequested];

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly reviews: Repository<Review>,
    private readonly projects: ProjectsService,
    private readonly versions: VersionsService,
  ) {}

  findAll(projectId: string) {
    return this.reviews.find({
      where: { projectId },
      relations: { version: true, submittedBy: true, reviewer: true },
      order: { createdAt: 'DESC' },
    });
  }

  async submit(projectId: string, userId: string) {
    const moved = await this.projects.changeStatus(
      projectId,
      SUBMITTABLE,
      ProjectStatus.Submitted,
    );
    if (!moved) {
      throw new ConflictException(
        'This project is already waiting for review or has been approved',
      );
    }
    try {
      const version = await this.versions.create(
        projectId,
        `Submitted for review, ${formatDay(new Date())}`,
        userId,
      );
      const { id } = await this.reviews.save(
        this.reviews.create({
          projectId,
          versionId: version.id,
          submittedById: userId,
        }),
      );
      return await this.findOne(projectId, id);
    } catch (error) {
      await this.projects.changeStatus(
        projectId,
        [ProjectStatus.Submitted],
        ProjectStatus.Draft,
      );
      throw error;
    }
  }

  async decide(
    projectId: string,
    reviewerId: string,
    decision: ReviewDecision,
    note: string,
  ) {
    if (decision === ReviewDecision.ChangesRequested && !note) {
      throw new BadRequestException(
        'Say what needs to change when you request changes',
      );
    }
    const pending = await this.reviews.findOne({
      where: { projectId, decision: ReviewDecision.Pending },
      order: { createdAt: 'DESC' },
    });
    if (!pending) {
      throw new ConflictException('Nothing is waiting for review');
    }
    const decided = await this.reviews.update(
      {
        id: pending.id,
        decision: ReviewDecision.Pending,
        reviewerId: IsNull(),
      },
      { decision, note, reviewerId, decidedAt: new Date() },
    );
    if (!decided.affected) {
      throw new ConflictException('Someone else has just reviewed this');
    }
    await this.projects.changeStatus(
      projectId,
      [ProjectStatus.Submitted],
      decision === ReviewDecision.Approved
        ? ProjectStatus.Approved
        : ProjectStatus.ChangesRequested,
    );
    return this.findOne(projectId, pending.id);
  }

  private findOne(projectId: string, id: string) {
    return this.reviews.findOneOrFail({
      where: { id, projectId },
      relations: { version: true, submittedBy: true, reviewer: true },
    });
  }
}

function formatDay(date: Date) {
  return date.toISOString().slice(0, 10);
}
