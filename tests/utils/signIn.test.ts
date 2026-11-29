import { describe, expect, it } from 'vitest';
import {
  isCompleteCode,
  isValidEmail,
  needsSecondStep,
  normalizeCode,
  signInProblem
} from '~/utils/signIn';

describe('sign-in helpers', () => {
  it('keeps only the six digits of a pasted code, with leading zeros', () => {
    expect(normalizeCode(' 012 345 ')).toBe('012345');
    expect(normalizeCode('0123456789')).toBe('012345');
    expect(isCompleteCode('012-345')).toBe(true);
    expect(isCompleteCode('01234')).toBe(false);
  });

  it('accepts ordinary email addresses only', () => {
    expect(isValidEmail(' amara@example.com ')).toBe(true);
    expect(isValidEmail('amara@')).toBe(false);
  });

  it('recognises the pending second-step response that has no token', () => {
    expect(needsSecondStep({ two_factor_required: true, two_factor_token: 'x' })).toBe(true);
    expect(needsSecondStep({ token: 'abc', user: {} })).toBe(false);
  });

  it('maps API failures to what the person should do next', () => {
    expect(signInProblem({ statusCode: 422 })).toBe('invalid');
    expect(signInProblem({ statusCode: 429 })).toBe('rate-limited');
    expect(signInProblem({ statusCode: 404 })).toBe('unavailable');
    expect(signInProblem({ statusCode: 500 })).toBe('other');
    expect(signInProblem(new TypeError('fetch failed'))).toBe('network');
  });
});
