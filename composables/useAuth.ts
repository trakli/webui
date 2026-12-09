interface AuthResponse {
  data?: { user: unknown; token?: string; [key: string]: unknown };
  [key: string]: unknown;
}

export const useAuth = () => {
  // Cookie management for persistence
  const userCookie = useCookie<unknown>('auth.user', {
    default: () => null,
    serialize: JSON.stringify,
    deserialize: JSON.parse,
    maxAge: 60 * 60 * 24 * 7 // 7 days
  });

  const tokenCookie = useCookie<string | null>('auth.token', {
    default: () => null,
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7
  });

  // Reactive state using useState (SSR-friendly)
  const user = useState<unknown>('auth.user', () => userCookie.value);
  const token = useState<string | null>('auth.token', () => tokenCookie.value);
  const workspaces = useState('workspaces', () => []);
  const canCreateWorkspaces = useState('workspaces.canCreate', () => false);

  const isAuthenticated = computed(() => !!user.value && !!token.value);

  // Sync auth state between cookies and reactive state
  const syncAuthState = () => {
    if (userCookie.value && !user.value) {
      user.value = userCookie.value;
    }
    if (tokenCookie.value && !token.value) {
      token.value = tokenCookie.value;
    }
  };

  syncAuthState();

  const startSession = (data: { user: unknown; token: string }) => {
    user.value = data.user;
    token.value = data.token;
    userCookie.value = data.user;
    tokenCookie.value = data.token;

    const { initializeData } = useDataManager();
    initializeData();
  };

  const login = async (credentials: { email: string; password: string }) => {
    try {
      const api = useApi();
      const response = await api<AuthResponse>('/login', {
        method: 'POST',
        body: credentials
      });

      if (response.data?.token)
        startSession({ user: response.data.user, token: response.data.token });

      return response;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const requestEmailCode = async (email: string) => {
    const api = useApi();
    await api('/login/email', { method: 'POST', body: { email } });
  };

  const verifyEmailCode = async (email: string, code: string) => {
    const api = useApi();
    const response = await api<AuthResponse>('/login/email/verify', {
      method: 'POST',
      body: { email, code }
    });

    if (response.data?.token)
      startSession({ user: response.data.user, token: response.data.token });

    return response;
  };

  const register = async (details: {
    email: string;
    password: string;
    name: string;
    phone?: string;
  }) => {
    try {
      const api = useApi();
      const response = await api<AuthResponse>('/register', {
        method: 'POST',
        body: details
      });

      if (response.data?.token)
        startSession({ user: response.data.user, token: response.data.token });

      return response;
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  };

  const logout = async () => {
    const { clear: clearOnboardingStatus } = useOnboardingStatus();

    try {
      const api = useApi();
      await api('/logout', {
        method: 'POST'
      });
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      user.value = null;
      token.value = null;
      userCookie.value = null;
      tokenCookie.value = null;
      clearOnboardingStatus();
      workspaces.value = [];
      canCreateWorkspaces.value = false;
      useCookie('trakli.space').value = null;
      resetSpaceFinance();

      const { clearData } = useDataManager();
      clearData();

      await navigateTo('/login');
    }
  };

  const fetchUser = async () => {
    try {
      if (!token.value) {
        user.value = null;
        return;
      }

      const api = useApi();
      const response = await api('/user');

      if (response?.data) {
        user.value = response.data;
        // Sync updated user data to cookie
        userCookie.value = response.data;
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);

      // Only a 401 means the session is gone; a server error or a dropped
      // connection must not sign a valid user out.
      const err = error as { response?: { status?: number }; statusCode?: number; status?: number };
      const status = err?.response?.status ?? err?.statusCode ?? err?.status;

      if (status !== 401) {
        return;
      }

      user.value = null;
      token.value = null;
      userCookie.value = null;
      tokenCookie.value = null;

      // Clear data since auth is invalid
      const { clearData } = useDataManager();
      clearData();
    }
  };

  return {
    user: readonly(user),
    token: readonly(token),
    isAuthenticated,
    login,
    requestEmailCode,
    verifyEmailCode,
    register,
    logout,
    fetchUser,
    syncAuthState
  };
};
