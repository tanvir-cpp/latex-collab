import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Project } from '../../projects/entities/project.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { ProjectVersion } from '../../versions/entities/project-version.entity.js';

export enum ReviewDecision {
  Pending = 'pending',
  Approved = 'approved',
  ChangesRequested = 'changes_requested',
}

@Entity('reviews')
export class Review {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column('uuid')
  projectId: string;

  @ManyToOne(() => Project, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project: Relation<Project>;

  @Column('uuid')
  versionId: string;

  @ManyToOne(() => ProjectVersion, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'versionId' })
  version: Relation<ProjectVersion>;

  @Column({ type: 'uuid', nullable: true })
  submittedById: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'submittedById' })
  submittedBy: Relation<User> | null;

  @Column({ type: 'uuid', nullable: true })
  reviewerId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewerId' })
  reviewer: Relation<User> | null;

  @Column({
    type: 'enum',
    enum: ReviewDecision,
    default: ReviewDecision.Pending,
  })
  decision: ReviewDecision;

  @Column({ type: 'text', default: '' })
  note: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  decidedAt: Date | null;
}
