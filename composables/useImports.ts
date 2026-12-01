import type {
  AutoCreateOptions,
  ImportSession,
  ProposedImportRule,
  SuggestionWithDuplicate,
  ConfirmPayload,
  ConfirmResponse,
  SuggestionChange
} from '~/types/import';
import { api } from '~/services/api';
import { extractApiErrors } from '~/utils/apiErrors';

const POLL_INTERVAL = 3000;
const LIVE_POLL_INTERVAL = 4000;
const FLASH_MS = 2500;

const IN_PROGRESS_STATUSES = ['analyzing', 'extracting', 'enriching', 'checking'];

export const useImports = () => {
  const currentSession = ref<ImportSession | null>(null);
  const sessions = useState<ImportSession[]>('import-sessions', () => []);
  const suggestions = ref<SuggestionWithDuplicate[]>([]);
  const isAnalyzing = ref(false);
  const isConfirming = ref(false);
  const error = ref<string | null>(null);
  const proposedRules = ref<ProposedImportRule[]>([]);
  const rulesToSave = ref<Set<number>>(new Set());

  const revision = ref(0);
  const flashIds = ref<Set<string>>(new Set());

  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let listTimer: ReturnType<typeof setInterval> | null = null;
  let liveTimer: ReturnType<typeof setInterval> | null = null;
  let flashTimer: ReturnType<typeof setTimeout> | null = null;
  let liveChannel: string | null = null;

  let nuxtApp: ReturnType<typeof useNuxtApp> | null = null;
  try {
    nuxtApp = useNuxtApp();
  } catch {
    nuxtApp = null;
  }

  const acceptedCount = computed(
    () => suggestions.value.filter((s) => s.status === 'accepted').length
  );
  const rejectedCount = computed(
    () => suggestions.value.filter((s) => s.status === 'rejected').length
  );
  const pendingCount = computed(
    () => suggestions.value.filter((s) => s.status === 'pending').length
  );
  const duplicateCount = computed(
    () => suggestions.value.filter((s) => s.duplicate !== null).length
  );

  const populateSuggestions = (session: ImportSession) => {
    currentSession.value = session;
    // wallet_id / party_id / category_id start as null. The page wires up a
    // reactive resolver that fills them in once the wallets/parties/categories
    // caches load -- doing it here would freeze a snapshot and miss late loads.
    suggestions.value = (session.suggestions || []).map((s, index) => ({
      ...s,
      status:
        s.skip || (!s.edited_by && s.duplicate?.match_type === 'exact')
          ? ('rejected' as const)
          : ('accepted' as const),
      edited: false,
      index,
      wallet_id: s.wallet_id ?? null,
      party_id: s.party_id ?? null,
      category_id: s.category_id ?? null
    }));
    proposedRules.value = session.metadata?.proposed_rules ?? [];
    rulesToSave.value = new Set();
    revision.value = session.revision ?? 0;
    if (session.status === 'ready') startLive(session.id);
    else stopLive();
  };

  const rowKey = (s: { id?: string; index: number }) => s.id ?? String(s.index);

  const rowSignature = (s: SuggestionWithDuplicate) =>
    JSON.stringify([
      s.amount,
      s.type,
      s.description,
      s.date,
      s.party,
      s.category,
      s.wallet,
      s.party_id,
      s.category_id,
      s.wallet_id,
      s.status
    ]);

  const applySession = (session: ImportSession) => {
    const before = new Map(suggestions.value.map((s) => [rowKey(s), rowSignature(s)]));
    populateSuggestions(session);
    const changed = suggestions.value
      .filter((s) => before.has(rowKey(s)) && before.get(rowKey(s)) !== rowSignature(s))
      .map(rowKey);
    if (!changed.length) return;
    flashIds.value = new Set(changed);
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      flashIds.value = new Set();
    }, FLASH_MS);
  };

  const refreshSession = async () => {
    const id = currentSession.value?.id;
    if (!id) return;
    try {
      const fresh = await api.imports.getSessionIfChanged(id, revision.value);
      if (fresh && currentSession.value?.id === id) applySession(fresh);
    } catch {
      return;
    }
  };

  const stopLive = () => {
    if (liveTimer) {
      clearInterval(liveTimer);
      liveTimer = null;
    }
    const echo = nuxtApp?.$echo;
    if (echo && liveChannel) echo.leave(liveChannel);
    liveChannel = null;
  };

  const startLive = (id: number) => {
    const channel = `import-session.${id}`;
    if (liveChannel === channel) return;
    stopLive();
    liveChannel = channel;
    nuxtApp?.$echo?.private(channel).listen('.updated', refreshSession);
    liveTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      refreshSession();
    }, LIVE_POLL_INTERVAL);
  };

  const pushChange = async (rows: SuggestionWithDuplicate[], set: SuggestionChange['set']) => {
    const id = currentSession.value?.id;
    const ids = rows.map((r) => r.id).filter((x): x is string => !!x);
    if (!id || !ids.length) return;
    try {
      const result = await api.imports.updateSuggestions(id, [{ ids, set }], revision.value);
      revision.value = result.revision;
    } catch {
      await refreshSession();
    }
  };

  const stopPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const pollSession = (sessionId: number) => {
    stopPolling();

    pollTimer = setInterval(async () => {
      try {
        const session = await api.imports.getSession(sessionId);

        currentSession.value = session;

        if (session.status === 'ready') {
          stopPolling();
          isAnalyzing.value = false;
          populateSuggestions(session);
        } else if (session.status === 'failed') {
          stopPolling();
          isAnalyzing.value = false;
          error.value = session.metadata?.error || 'Analysis failed';
          currentSession.value = null;
        }
      } catch {
        stopPolling();
        isAnalyzing.value = false;
        error.value = 'Lost connection while checking analysis status';
      }
    }, POLL_INTERVAL);
  };

  const analyzeFile = async (file: File, documentType?: string, notes?: string) => {
    isAnalyzing.value = true;
    error.value = null;
    currentSession.value = null;
    suggestions.value = [];

    try {
      const session = await api.imports.analyze(file, documentType, notes);
      currentSession.value = session;

      if (session.status === 'ready') {
        isAnalyzing.value = false;
        populateSuggestions(session);
      } else if (session.status === 'failed') {
        isAnalyzing.value = false;
        error.value = session.metadata?.error || 'Analysis failed';
        currentSession.value = null;
      } else {
        pollSession(session.id);
      }
    } catch (err: unknown) {
      error.value = extractApiErrors(err);
      currentSession.value = null;
      suggestions.value = [];
      isAnalyzing.value = false;
    }
  };

  const stopListPolling = () => {
    if (listTimer) {
      clearInterval(listTimer);
      listTimer = null;
    }
  };

  const loadSessions = async () => {
    try {
      sessions.value = await api.imports.getSessions();
    } catch {
      // Non-fatal: leave the list as-is and let the user retry.
      return;
    }

    // Keep badges fresh while any import is still analyzing.
    const anyInProgress = () => sessions.value.some((s) => IN_PROGRESS_STATUSES.includes(s.status));
    if (anyInProgress() && !listTimer) {
      listTimer = setInterval(async () => {
        try {
          sessions.value = await api.imports.getSessions();
        } catch {
          stopListPolling();
          return;
        }
        if (!anyInProgress()) stopListPolling();
      }, POLL_INTERVAL);
    } else if (!anyInProgress()) {
      stopListPolling();
    }
  };

  const removeSession = async (id: number) => {
    await api.imports.deleteSession(id);
    sessions.value = sessions.value.filter((s) => s.id !== id);
  };

  const openSession = async (id: number) => {
    error.value = null;
    isAnalyzing.value = false;

    try {
      const session = await api.imports.getSession(id);
      currentSession.value = session;

      if (session.status === 'ready' || session.status === 'confirmed') {
        populateSuggestions(session);
      } else if (session.status === 'failed') {
        error.value = session.metadata?.error || 'Analysis failed';
        currentSession.value = null;
      } else if (IN_PROGRESS_STATUSES.includes(session.status)) {
        isAnalyzing.value = true;
        pollSession(id);
      }
    } catch (err: unknown) {
      error.value = extractApiErrors(err);
      currentSession.value = null;
    }
  };

  const acceptSuggestion = (index: number) => {
    const s = suggestions.value.find((s) => s.index === index);
    if (s) s.status = 'accepted';
  };

  const rejectSuggestion = (index: number) => {
    const s = suggestions.value.find((s) => s.index === index);
    if (s) s.status = 'rejected';
  };

  const toggleSuggestion = (index: number) => {
    const s = suggestions.value.find((s) => s.index === index);
    if (s) {
      s.status = s.status === 'accepted' ? 'rejected' : 'accepted';
      pushChange([s], { skip: s.status === 'rejected' });
    }
  };

  const acceptAll = () => {
    suggestions.value.forEach((s) => {
      s.status = 'accepted';
    });
    pushChange(suggestions.value, { skip: false });
  };

  const rejectAll = () => {
    suggestions.value.forEach((s) => {
      s.status = 'rejected';
    });
    pushChange(suggestions.value, { skip: true });
  };

  const SYNCED_FIELDS = [
    'amount',
    'type',
    'description',
    'date',
    'wallet_id',
    'party_id',
    'category_id'
  ] as const;

  const editSuggestion = (index: number, edits: Partial<SuggestionWithDuplicate>) => {
    const s = suggestions.value.find((s) => s.index === index);
    if (s) {
      Object.assign(s, edits, { edited: true });
      const set: SuggestionChange['set'] = {};
      for (const field of SYNCED_FIELDS) {
        if (field in edits) Object.assign(set, { [field]: edits[field] });
      }
      if (Object.keys(set).length) pushChange([s], set);
    }
  };

  const toggleRuleToSave = (index: number) => {
    const next = new Set(rulesToSave.value);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    rulesToSave.value = next;
  };

  const confirmImport = async (
    autoCreate: AutoCreateOptions = { wallets: false, parties: false, categories: false }
  ): Promise<ConfirmResponse | null> => {
    if (!currentSession.value) return null;

    isConfirming.value = true;
    error.value = null;

    const accepted: ConfirmPayload['accepted'] = [];
    for (const s of suggestions.value) {
      if (s.status !== 'accepted') continue;

      const item: ConfirmPayload['accepted'][number] = { index: s.index };
      if (s.wallet_id != null) item.wallet_id = s.wallet_id;
      if (s.party_id != null) item.party_id = s.party_id;
      if (s.category_id != null) item.category_id = s.category_id;
      if (s.edited) {
        if (s.amount != null) item.amount = s.amount;
        if (s.type) item.type = s.type;
        if (s.description != null) item.description = s.description;
        if (s.date) item.date = s.date;
      }
      accepted.push(item);
    }

    try {
      const result = await api.imports.confirm({
        session_id: currentSession.value.id,
        accepted,
        auto_create_wallets: autoCreate.wallets,
        auto_create_parties: autoCreate.parties,
        auto_create_categories: autoCreate.categories,
        save_rules: proposedRules.value
          .filter((_, i) => rulesToSave.value.has(i))
          .map(({ target_name: _name, matches: _matches, ...rule }) => rule)
      });
      if (result.errors.length === 0) {
        currentSession.value.status = 'confirmed';
      }
      return result;
    } catch (err: unknown) {
      error.value = extractApiErrors(err);
      return null;
    } finally {
      isConfirming.value = false;
    }
  };

  const reset = () => {
    stopPolling();
    stopLive();
    currentSession.value = null;
    suggestions.value = [];
    proposedRules.value = [];
    rulesToSave.value = new Set();
    error.value = null;
    isAnalyzing.value = false;
    isConfirming.value = false;
  };

  if (import.meta.client) {
    onUnmounted(() => {
      stopPolling();
      stopListPolling();
      stopLive();
      if (flashTimer) clearTimeout(flashTimer);
    });
  }

  return {
    currentSession,
    sessions,
    suggestions,
    isAnalyzing,
    isConfirming,
    error,
    acceptedCount,
    rejectedCount,
    pendingCount,
    duplicateCount,
    proposedRules,
    rulesToSave,
    toggleRuleToSave,
    analyzeFile,
    acceptSuggestion,
    rejectSuggestion,
    toggleSuggestion,
    acceptAll,
    rejectAll,
    editSuggestion,
    confirmImport,
    loadSessions,
    openSession,
    removeSession,
    refreshSession,
    flashIds,
    reset
  };
};
