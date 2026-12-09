/**
 * The session token. A cookie ref only writes `document.cookie` on its next flush, so right after
 * login the cookie is still empty; the shared state is set at once and wins whenever it is set.
 */
export function authToken(): string | null {
  const state = useState<string | null | undefined>('auth.token');
  if (state.value !== undefined) return state.value;
  return useCookie<string | null>('auth.token').value ?? null;
}

export function checkAuth(): boolean {
  if (typeof window === 'undefined') return false;
  return !!authToken();
}
