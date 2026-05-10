export type CampaignStatus = 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed';
export type CampaignType = 'email' | 'sms' | 'push' | 'in_app';
export interface Campaign {
    id: string;
    name: string;
    description?: string;
    type: CampaignType;
    status: CampaignStatus;
    organizationId: string;
    templateId?: string;
    audienceFilters?: Record<string, unknown>;
    settings?: Record<string, unknown>;
    scheduledAt?: string;
    startedAt?: string;
    completedAt?: string;
    totalRecipients: number;
    totalSent: number;
    totalDelivered: number;
    totalOpened: number;
    totalClicked: number;
    totalBounced: number;
    totalUnsubscribed: number;
    createdById: string;
    createdAt: string;
    updatedAt: string;
}
export type ContactStatus = 'active' | 'unsubscribed' | 'bounced' | 'spam';
export interface Contact {
    id: string;
    organizationId: string;
    email: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    status: ContactStatus;
    metadata?: Record<string, unknown>;
    tags?: string[];
    source?: string;
    emailsSent: number;
    emailsOpened: number;
    emailsClicked: number;
    lastContactedAt?: string;
    createdAt: string;
    updatedAt: string;
}
export type TemplateType = 'email' | 'sms' | 'push';
export interface Template {
    id: string;
    organizationId: string;
    name: string;
    description?: string;
    type: TemplateType;
    subject?: string;
    content: string;
    htmlContent?: string;
    variables?: string[];
    isDefault: boolean;
    previewUrl?: string;
    thumbnailUrl?: string;
    createdAt: string;
    updatedAt: string;
}
export type UserRole = 'super_admin' | 'admin' | 'manager' | 'viewer';
export interface User {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    organizationId: string;
    isActive: boolean;
    lastLoginAt?: string;
    emailVerifiedAt?: string;
    createdAt: string;
    updatedAt: string;
}
export interface AnalyticsOverview {
    totalCampaigns: number;
    totalContacts: number;
    totalSent: number;
    totalOpened: number;
    totalClicked: number;
    avgOpenRate: number;
    avgClickRate: number;
}
export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
}
export interface PaginatedResponse<T> {
    success: boolean;
    data: T[];
    total: number;
    page: number;
    limit: number;
}
export interface ApiError {
    success: false;
    error: {
        code: string;
        message: string;
    };
}
export interface TokenPair {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
}
export interface LoginResponse {
    user: User;
    tokens: TokenPair;
}
//# sourceMappingURL=index.d.ts.map