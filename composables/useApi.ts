import { authToken } from '~/utils/auth';

let isRedirectingToLogin = false;

export const useApi = () => {
  const config = useRuntimeConfig();
  const token = authToken();
  const localeCookie = useCookie('i18n_redirected');

  return $fetch.create({
    baseURL: config.public.apiBase as string,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Accept-Language': localeCookie.value || 'en'
    },

    onResponseError({ response }) {
      if (response.status === 401) {
        const userState = useState('auth.user');
        const tokenState = useState('auth.token');
        const userCookie = useCookie('auth.user');
        const tokenCookieRef = useCookie('auth.token');

        userState.value = null;
        tokenState.value = null;
        userCookie.value = null;
        tokenCookieRef.value = null;

        if (
          import.meta.client &&
          !isRedirectingToLogin &&
          !window.location.pathname.includes('/login')
        ) {
          isRedirectingToLogin = true;
          window.location.href = '/login';
        }
      }

      console.error('API Error:', response._data);
    }
  });
};
