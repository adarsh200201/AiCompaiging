/**
 * Format a number as a percentage string
 */
export declare function formatPercent(value: number, decimals?: number): string;
/**
 * Format large numbers with locale-aware comma separators
 */
export declare function formatNumber(value: number): string;
/**
 * Calculate percentage (safe division)
 */
export declare function calcPercent(numerator: number, denominator: number): number;
/**
 * Truncate a string to a maximum length
 */
export declare function truncate(str: string, maxLength: number): string;
/**
 * Simple mustache-style template rendering
 */
export declare function renderTemplate(template: string, variables: Record<string, string>): string;
/**
 * Generate a slug from a string
 */
export declare function slugify(str: string): string;
/**
 * Check if an email address is valid
 */
export declare function isValidEmail(email: string): boolean;
/**
 * Parse CSV content into an array of record objects
 */
export declare function parseCsvLine(line: string): string[];
/**
 * Deep clone an object
 */
export declare function deepClone<T>(obj: T): T;
/**
 * Sleep for a given number of milliseconds
 */
export declare function sleep(ms: number): Promise<void>;
/**
 * Retry an async function with backoff
 */
export declare function retryWithBackoff<T>(fn: () => Promise<T>, maxAttempts?: number, baseDelay?: number): Promise<T>;
//# sourceMappingURL=index.d.ts.map