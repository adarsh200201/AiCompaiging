import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Organization } from './Organization';
import { CampaignEvent } from './CampaignEvent';

export enum ContactStatus {
  ACTIVE = 'active',
  UNSUBSCRIBED = 'unsubscribed',
  BOUNCED = 'bounced',
  SPAM = 'spam',
}

@Entity('contacts')
@Index(['email', 'organizationId'], { unique: true })
@Index(['organizationId', 'status'])
@Index(['organizationId', 'createdAt'])
export class Contact {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  organizationId: string;

  @ManyToOne(() => Organization, (org) => org.contacts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @Column()
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ type: 'enum', enum: ContactStatus, default: ContactStatus.ACTIVE })
  status: ContactStatus;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown>;

  @Column({ type: 'simple-array', nullable: true })
  tags: string[];

  @Column({ nullable: true })
  source: string;

  @Column({ default: 0 })
  emailsSent: number;

  @Column({ default: 0 })
  emailsOpened: number;

  @Column({ default: 0 })
  emailsClicked: number;

  @Column({ nullable: true })
  unsubscribedAt: Date;

  @Column({ nullable: true })
  lastContactedAt: Date;

  @OneToMany(() => CampaignEvent, (event) => event.contact)
  campaignEvents: CampaignEvent[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  get fullName(): string {
    return `${this.firstName || ''} ${this.lastName || ''}`.trim();
  }
}
