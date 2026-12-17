import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { Project } from '../../projects/entities/project.entity.js';

export enum FileKind {
  Text = 'text',
  Asset = 'asset',
}

@Entity('files')
@Unique(['projectId', 'path'])
export class ProjectFile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  projectId: string;

  @ManyToOne(() => Project, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project: Relation<Project>;

  @Column()
  path: string;

  @Column({ type: 'enum', enum: FileKind, default: FileKind.Text })
  kind: FileKind;

  @Column({ type: 'text', default: '' })
  content: string;

  @Column({ type: 'bytea', nullable: true, select: false })
  yjsState: Buffer | null;

  @Column({ type: 'varchar', nullable: true })
  storageKey: string | null;

  @Column({ type: 'varchar', nullable: true })
  mimeType: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
