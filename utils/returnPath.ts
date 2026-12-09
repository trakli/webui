const RETURN_PATHS = [
  /^\/invitations\/[A-Za-z0-9]+$/,
  /^\/oauth\/consent\?authorization_request=[A-Za-z0-9-]+$/
];

export function returnPath(value: unknown): string | null {
  return typeof value === 'string' && RETURN_PATHS.some((path) => path.test(value)) ? value : null;
}

export function usePendingReturn() {
  const cookie = useCookie<string | null>('trakli.return', {
    maxAge: 60 * 60 * 24,
    sameSite: 'lax'
  });

  function remember(path: string) {
    cookie.value = returnPath(path);
  }

  function take(fallback?: unknown): string | null {
    const path = returnPath(fallback) ?? returnPath(cookie.value);
    cookie.value = null;
    return path;
  }

  return { remember, take };
}
