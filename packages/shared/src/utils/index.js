"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatPercent = formatPercent;
exports.formatNumber = formatNumber;
exports.calcPercent = calcPercent;
exports.truncate = truncate;
exports.renderTemplate = renderTemplate;
exports.slugify = slugify;
exports.isValidEmail = isValidEmail;
exports.parseCsvLine = parseCsvLine;
exports.deepClone = deepClone;
exports.sleep = sleep;
exports.retryWithBackoff = retryWithBackoff;
/**
 * Format a number as a percentage string
 */
function formatPercent(value, decimals = 1) {
    return `${value.toFixed(decimals)}%`;
}
/**
 * Format large numbers with locale-aware comma separators
 */
function formatNumber(value) {
    return value.toLocaleString();
}
/**
 * Calculate percentage (safe division)
 */
function calcPercent(numerator, denominator) {
    if (!denominator)
        return 0;
    return (numerator / denominator) * 100;
}
/**
 * Truncate a string to a maximum length
 */
function truncate(str, maxLength) {
    if (str.length <= maxLength)
        return str;
    return `${str.slice(0, maxLength)}…`;
}
/**
 * Simple mustache-style template rendering
 */
function renderTemplate(template, variables) {
    return Object.entries(variables).reduce((tpl, [key, value]) => {
        return tpl.replace(new RegExp(`{{\\s*${key}\\s*}}`, 'g'), value);
    }, template);
}
/**
 * Generate a slug from a string
 */
function slugify(str) {
    return str
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
}
/**
 * Check if an email address is valid
 */
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
/**
 * Parse CSV content into an array of record objects
 */
function parseCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        if (line[i] === '"') {
            inQuotes = !inQuotes;
        }
        else if (line[i] === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        }
        else {
            current += line[i];
        }
    }
    result.push(current.trim());
    return result;
}
/**
 * Deep clone an object
 */
function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}
/**
 * Sleep for a given number of milliseconds
 */
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
/**
 * Retry an async function with backoff
 */
async function retryWithBackoff(fn, maxAttempts = 3, baseDelay = 1000) {
    let attempt = 0;
    while (attempt < maxAttempts) {
        try {
            return await fn();
        }
        catch (err) {
            attempt++;
            if (attempt >= maxAttempts)
                throw err;
            await sleep(baseDelay * Math.pow(2, attempt - 1));
        }
    }
    throw new Error('Max attempts reached');
}
//# sourceMappingURL=index.js.map