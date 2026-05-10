export declare const CAMPAIGN_STATUS: {
    readonly DRAFT: "draft";
    readonly SCHEDULED: "scheduled";
    readonly RUNNING: "running";
    readonly PAUSED: "paused";
    readonly COMPLETED: "completed";
    readonly CANCELLED: "cancelled";
    readonly FAILED: "failed";
};
export declare const CAMPAIGN_TYPE: {
    readonly EMAIL: "email";
    readonly SMS: "sms";
    readonly PUSH: "push";
    readonly IN_APP: "in_app";
};
export declare const CONTACT_STATUS: {
    readonly ACTIVE: "active";
    readonly UNSUBSCRIBED: "unsubscribed";
    readonly BOUNCED: "bounced";
    readonly SPAM: "spam";
};
export declare const USER_ROLE: {
    readonly SUPER_ADMIN: "super_admin";
    readonly ADMIN: "admin";
    readonly MANAGER: "manager";
    readonly VIEWER: "viewer";
};
export declare const PAGINATION: {
    readonly DEFAULT_PAGE: 1;
    readonly DEFAULT_LIMIT: 20;
    readonly MAX_LIMIT: 100;
};
export declare const CACHE_TTL: {
    readonly SHORT: 60;
    readonly MEDIUM: 300;
    readonly LONG: 3600;
    readonly DAY: 86400;
};
export declare const QUEUE_NAMES: {
    readonly CAMPAIGN_EXECUTION: "campaign-execution";
    readonly EMAIL_SENDING: "email-sending";
    readonly SMS_SENDING: "sms-sending";
    readonly PUSH_SENDING: "push-sending";
    readonly WEBHOOK_PROCESSING: "webhook-processing";
};
export declare const HTTP_STATUS: {
    readonly OK: 200;
    readonly CREATED: 201;
    readonly BAD_REQUEST: 400;
    readonly UNAUTHORIZED: 401;
    readonly FORBIDDEN: 403;
    readonly NOT_FOUND: 404;
    readonly CONFLICT: 409;
    readonly INTERNAL_SERVER: 500;
};
//# sourceMappingURL=index.d.ts.map