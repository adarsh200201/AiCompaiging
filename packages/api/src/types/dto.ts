// Contact DTOs
export interface CreateContactDto {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
  source?: string;
}

export interface UpdateContactDto {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface ContactResponseDto {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  phone?: string;
  status: string;
  tags?: string[];
  emailsSent: number;
  emailsOpened: number;
  emailsClicked: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BulkImportContactsDto {
  contacts: CreateContactDto[];
  tagOnImport?: string[];
}

// Template DTOs
export interface CreateTemplateDto {
  name: string;
  type: 'email' | 'sms' | 'push';
  subject?: string;
  content: string;
  htmlContent?: string;
  variables?: string[];
  description?: string;
}

export interface UpdateTemplateDto {
  name?: string;
  subject?: string;
  content?: string;
  htmlContent?: string;
  variables?: string[];
  description?: string;
  isDefault?: boolean;
}

export interface TemplateResponseDto {
  id: string;
  name: string;
  type: string;
  subject?: string;
  content: string;
  variables?: string[];
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Campaign DTOs
export interface CreateCampaignDto {
  name: string;
  description?: string;
  type: 'email' | 'sms' | 'push' | 'in_app';
  templateId?: string;
  recipientContactIds?: string[];
  audienceFilters?: Record<string, unknown>;
  settings?: Record<string, unknown>;
}

export interface UpdateCampaignDto {
  name?: string;
  description?: string;
  templateId?: string;
  recipientContactIds?: string[];
  audienceFilters?: Record<string, unknown>;
  settings?: Record<string, unknown>;
}

export interface SendCampaignDto {
  scheduledAt?: Date;
  sendImmediately?: boolean;
}

export interface CampaignResponseDto {
  id: string;
  name: string;
  description?: string;
  type: string;
  status: string;
  totalRecipients: number;
  totalSent: number;
  totalDelivered: number;
  totalOpened: number;
  totalClicked: number;
  totalBounced: number;
  totalUnsubscribed: number;
  openRate: number;
  clickRate: number;
  createdAt: Date;
  updatedAt: Date;
  scheduledAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
}

// Analytics DTOs
export interface CampaignAnalyticsDto {
  campaignId: string;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  unsubscribed: number;
  openRate: number;
  clickRate: number;
  conversionRate?: number;
}

export interface ContactEngagementDto {
  contactId: string;
  email: string;
  totalEmailsSent: number;
  totalEmailsOpened: number;
  totalEmailsClicked: number;
  engagementScore: number;
  lastEngagementAt?: Date;
}

export interface OrganizationAnalyticsDto {
  totalContacts: number;
  totalCampaigns: number;
  activeCampaigns: number;
  completedCampaigns: number;
  averageOpenRate: number;
  averageClickRate: number;
  totalEmailsSent: number;
  topPerformingCampaigns: CampaignAnalyticsDto[];
  topEngagedContacts: ContactEngagementDto[];
}

// User DTOs
export interface RegisterUserDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface LoginUserDto {
  email: string;
  password: string;
}

export interface UserResponseDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: string;
  organizationId?: string;
  isActive: boolean;
  emailVerifiedAt?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
}

export interface AuthResponseDto {
  user: UserResponseDto;
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
}

// Organization DTOs
export interface CreateOrganizationDto {
  name: string;
  plan?: 'free' | 'starter' | 'pro' | 'enterprise';
  website?: string;
}

export interface OrganizationResponseDto {
  id: string;
  name: string;
  plan: string;
  logoUrl?: string;
  website?: string;
  isActive: boolean;
  maxContacts: number;
  maxCampaigns: number;
  users: UserResponseDto[];
  createdAt: Date;
  updatedAt: Date;
}

// Webhook DTOs
export interface WebhookEventDto {
  type: string;
  campaignId?: string;
  contactId?: string;
  payload: Record<string, unknown>;
  timestamp: Date;
}

export interface WebhookResponseDto {
  id: string;
  eventType: string;
  status: string;
  campaignId?: string;
  contactId?: string;
  createdAt: Date;
  deliveredAt?: Date;
}
