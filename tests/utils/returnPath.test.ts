import { describe, expect, it } from 'vitest';
import { returnPath } from '~/utils/returnPath';

describe('returnPath', () => {
  it('accepts an invitation link', () => {
    expect(returnPath('/invitations/abc123')).toBe('/invitations/abc123');
  });

  it('accepts a consent request', () => {
    const path = '/oauth/consent?authorization_request=9f1c2d3e-4b5a-6789-abcd-ef0123456789';
    expect(returnPath(path)).toBe(path);
  });

  it.each([
    '/dashboard',
    'https://evil.example/oauth/consent?authorization_request=abc',
    '//evil.example/invitations/abc',
    '/oauth/consent?authorization_request=abc&next=https://evil.example',
    null,
    undefined
  ])('refuses %s', (value) => {
    expect(returnPath(value)).toBeNull();
  });
});
