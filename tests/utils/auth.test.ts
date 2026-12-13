import { describe, it, expect, vi, afterEach } from 'vitest';
import { ref } from 'vue';
import { authToken, checkAuth } from '@/utils/auth';

const stub = (state: string | null | undefined, cookie: string | null) => {
  vi.stubGlobal('useState', () => ref(state));
  vi.stubGlobal('useCookie', () => ({ value: cookie }));
};

describe('authToken', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sees a session that has started before its cookie is written', () => {
    stub('fresh-token', null);
    expect(authToken()).toBe('fresh-token');
    expect(checkAuth()).toBe(true);
  });

  it('reads the cookie when the session state has not been set up yet', () => {
    stub(undefined, 'saved-token');
    expect(authToken()).toBe('saved-token');
  });

  it('treats a cleared session as logged out even while the old cookie remains', () => {
    stub(null, 'old-token');
    expect(authToken()).toBeNull();
    expect(checkAuth()).toBe(false);
  });
});
