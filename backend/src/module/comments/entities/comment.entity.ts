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
import { ProjectFile } from '../../files/entities/project-file.entity.js';
import { Project } from '../../projects/entities/project.entity.js';
import { User } from '../../users/entities/user.entity.js';

@Entity('comments')
export class Comment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column('uuid')
  projectId: string;

  @ManyToOne(() => Project, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project: Relation<Project>;

  @Column('uuid')
  fileId: string;

  @ManyToOne(() => ProjectFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fileId' })
  file: Relation<ProjectFile>;

  @Column('uuid')
  authorId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'authorId' })
  author: Relation<User>;

  @Column({ type: 'uuid', nullable: true })
  parentId: string | null;

  @ManyToOne(() => Comment, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'parentId' })
  parent: Relation<Comment> | null;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'text', default: '' })
  quote: string;

  @Column({ type: 'varchar', nullable: true })
  anchorStart: string | null;

  @Column({ type: 'varchar', nullable: true })
  anchorEnd: string | null;

  @Column({ default: false })
  resolved: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
