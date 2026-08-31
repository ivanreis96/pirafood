import { normalizeEmail } from './email-normalization.util';

describe('normalizeEmail', () => {
  it('lowercases mixed-case email addresses', () => {
    expect(normalizeEmail('User@Example.com')).toBe('user@example.com');
  });

  it('trims surrounding whitespace', () => {
    expect(normalizeEmail('  user@example.com  ')).toBe('user@example.com');
  });

  it('combines trimming and lowercasing', () => {
    expect(normalizeEmail('  User@Example.COM ')).toBe('user@example.com');
  });
});
