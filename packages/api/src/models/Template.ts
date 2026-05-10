import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from './User';
import { Organization } from './Organization';
import { Campaign } from './Campaign';

export enum TemplateType {
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
}

@Entity('templates')
@Index(['organizationId', 'type'])
@Index(['organizationId', 'createdAt'])
export class Template {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  organizationId: string;

  @ManyToOne(() => Organization, (org) => org.templates, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @Column({ nullable: true })
  createdById: string;

  @ManyToOne(() => User, (user) => user.templates, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'enum', enum: TemplateType })
  type: TemplateType;

  @Column({ nullable: true })
  subject: string; // For emails

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'text', nullable: true })
  htmlContent: string; // For emails

  @Column({ type: 'jsonb', nullable: true })
  variables: string[]; // Template variables like {{firstName}}

  @Column({ default: false })
  isDefault: boolean;

  @Column({ nullable: true })
  previewUrl: string;

  @Column({ nullable: true })
  thumbnailUrl: string;

  @OneToMany(() => Campaign, (campaign) => campaign.template)
  campaigns: Campaign[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
