"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HTTP_STATUS = exports.QUEUE_NAMES = exports.CACHE_TTL = exports.PAGINATION = exports.USER_ROLE = exports.CONTACT_STATUS = exports.CAMPAIGN_TYPE = exports.CAMPAIGN_STATUS = void 0;
// Campaign status values
exports.CAMPAIGN_STATUS = {
    DRAFT: 'draft',
    SCHEDULED: 'scheduled',
    RUNNING: 'running',
    PAUSED: 'paused',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    FAILED: 'failed',
};
// Campaign type values
exports.CAMPAIGN_TYPE = {
    EMAIL: 'email',
    SMS: 'sms',
    PUSH: 'push',
    IN_APP: 'in_app',
};
// Contact status values
exports.CONTACT_STATUS = {
    ACTIVE: 'active',
    UNSUBSCRIBED: 'unsubscribed',
    BOUNCED: 'bounced',
    SPAM: 'spam',
};
// User roles
exports.USER_ROLE = {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    MANAGER: 'manager',
    VIEWER: 'viewer',
};
// Pagination defaults
exports.PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
};
// Cache TTLs (in seconds)
exports.CACHE_TTL = {
    SHORT: 60, // 1 minute
    MEDIUM: 300, // 5 minutes
    LONG: 3600, // 1 hour
    DAY: 86400, // 1 day
};
// Queue names
exports.QUEUE_NAMES = {
    CAMPAIGN_EXECUTION: 'campaign-execution',
    EMAIL_SENDING: 'email-sending',
    SMS_SENDING: 'sms-sending',
    PUSH_SENDING: 'push-sending',
    WEBHOOK_PROCESSING: 'webhook-processing',
};
// HTTP Status codes
exports.HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    INTERNAL_SERVER: 500,
};
//# sourceMappingURL=index.js.map