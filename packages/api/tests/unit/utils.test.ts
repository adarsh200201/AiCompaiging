import { formatPercent, formatNumber, calcPercent, truncate, slugify, isValidEmail, renderTemplate } from '../../../src/utils';

describe('formatPercent', () => {
  it('formats number as percentage', () => {
    expect(formatPercent(45.678)).toBe('45.7%');
    expect(formatPercent(100)).toBe('100.0%');
    expect(formatPercent(0)).toBe('0.0%');
  });
});

describe('calcPercent', () => {
  it('returns percentage safely', () => {
    expect(calcPercent(50, 200)).toBe(25);
    expect(calcPercent(0, 0)).toBe(0); // No division by zero
    expect(calcPercent(100, 100)).toBe(100);
  });
});

describe('truncate', () => {
  it('truncates long strings', () => {
    expect(truncate('Hello World', 5)).toBe('Hello…');
    expect(truncate('Hi', 10)).toBe('Hi');
  });
});

describe('slugify', () => {
  it('creates URL-safe slugs', () => {
    expect(slugify('Hello World!')).toBe('hello-world');
    expect(slugify('My Campaign 2024')).toBe('my-campaign-2024');
  });
});

describe('isValidEmail', () => {
  it('validates email addresses', () => {
    expect(isValidEmail('test@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
});

describe('renderTemplate', () => {
  it('replaces mustache variables', () => {
    const result = renderTemplate('Hello {{firstName}}!', { firstName: 'John' });
    expect(result).toBe('Hello John!');
  });

  it('handles multiple variables', () => {
    const result = renderTemplate('Hi {{name}}, you have {{count}} messages', {
      name: 'Alice', count: '5',
    });
    expect(result).toBe('Hi Alice, you have 5 messages');
  });
});
