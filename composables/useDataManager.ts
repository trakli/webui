import { readonly } from 'vue';
import { extractApiErrors } from '~/utils/apiErrors';
import { CONFIGURATION_KEYS } from '~/utils/configurationKeys';

const SUPPORTED_LOCALES = ['en', 'fr', 'es', 'de', 'pt', 'it', 'ar'];

export const useDataManager = () => {
  // Centralized state using useState with unique keys
  const isInitialized = useState('data.initialized', () => false);
  const isLoading = useState('data.loading', () => false);
  const error = useState<string | null>('data.error', () => null);
  const lastInitTime = useState('data.lastInitTime', () => 0);

  // Get locale cookie at top level to avoid context issues
  const localeCookie = useCookie('i18n_redirected');

  const initializeData = async () => {
    // Prevent duplicate initialization
    if (isLoading.value) return;

    // Check authentication before initializing
    const { isAuthenticated } = useAuth();
    if (!isAuthenticated.value) {
      isInitialized.value = false;
      return;
    }

    isLoading.value = true;
    error.value = null;

    try {
      const { loadAllData } = useSharedData();
      const { refreshTransactions } = useTransactions();

      // Honor the shared-data cache; logout already clears it for a fresh session.
      // Shared data and transactions load concurrently instead of in series.
      await Promise.all([loadAllData(false), refreshTransactions()]);

      // Apply saved language preference via cookie (avoids useI18n context issues)
      const { configurationsMap } = useSharedData();
      const savedLang = configurationsMap.value?.[CONFIGURATION_KEYS.LANGUAGE];
      if (savedLang && SUPPORTED_LOCALES.includes(savedLang)) {
        if (localeCookie.value !== savedLang) {
          localeCookie.value = savedLang;
        }
      }

      isInitialized.value = true;
      lastInitTime.value = Date.now();

      // Integrations are non-critical and additive. Load them after the token
      // cookie has settled (fresh login writes it asynchronously) and never let
      // a failure here disrupt the session.
      const { load: loadIntegrations } = useIntegrations();
      loadIntegrations().catch(() => []);
    } catch (err) {
      error.value = extractApiErrors(err);
      isInitialized.value = false;
    } finally {
      isLoading.value = false;
    }
  };

  const clearData = () => {
    // Reset manager state
    isInitialized.value = false;
    isLoading.value = false;
    error.value = null;
    lastInitTime.value = 0;

    // Clear data in composables
    try {
      const { clearAllData } = useSharedData();
      const { clearTransactions } = useTransactions();
      const { clear: clearIntegrations } = useIntegrations();

      clearAllData();
      clearTransactions();
      clearIntegrations();
    } catch (err) {
      console.warn('[DataManager] Error clearing data:', err);
    }
  };

  const refreshData = async () => {
    clearData();
    await initializeData();
  };

  return {
    // Read-only state
    isInitialized: readonly(isInitialized),
    isLoading: readonly(isLoading),
    error: readonly(error),
    lastInitTime: readonly(lastInitTime),

    // Actions
    initializeData,
    clearData,
    refreshData
  };
};
