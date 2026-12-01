import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import ImportAssistant from '@/components/imports/ImportAssistant.vue';
import captured from '../fixtures/importConversation.json';

const states: Record<string, ReturnType<typeof ref>> = {};
vi.stubGlobal('useState', (key: string, init?: () => unknown) => {
  if (!states[key]) states[key] = ref(init ? init() : null);
  return states[key];
});

const mockRules = vi.fn();
vi.mock('@/services/api/importRulesApi', () => ({
  importRulesApi: { list: (...a: unknown[]) => mockRules(...a) }
}));

const mockGet = vi.fn();
const mockAsk = vi.fn();
vi.mock('@/services/api/importsApi', () => {
  const importsApi = {
    getConversation: (...a: unknown[]) => mockGet(...a),
    ask: (...a: unknown[]) => mockAsk(...a)
  };
  return { default: importsApi, importsApi };
});

const mockLoadParties = vi.fn();
const mockLoadCategories = vi.fn();
const mockLoadWallets = vi.fn();
vi.mock('~/composables/useSharedData', () => ({
  useSharedData: () => ({
    loadParties: (...a: unknown[]) => mockLoadParties(...a),
    loadCategories: (...a: unknown[]) => mockLoadCategories(...a),
    loadWallets: (...a: unknown[]) => mockLoadWallets(...a)
  })
}));

const stubs = {
  ChatMessageList: {
    props: ['messages'],
    emits: ['reload'],
    template:
      '<ol><li v-for="m in messages" :key="m.id">{{ m.role }}:{{ m.status }}</li><button class="changed" @click="$emit(\'reload\')" /></ol>'
  },
  ChatComposer: {
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue', 'submit'],
    template: '<form @submit.prevent="$emit(\'submit\')"><input :value="modelValue" /></form>'
  }
};

const mountPanel = () =>
  mount(ImportAssistant, {
    props: { importSessionId: captured.session_id, fileName: 'statement.csv' },
    global: { stubs }
  });

describe('ImportAssistant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRules.mockResolvedValue([{ id: 'a' }, { id: 'b' }]);
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('polls while the reply is pending and reports when it settles', async () => {
    mockGet
      .mockResolvedValueOnce(captured.pending.data)
      .mockResolvedValueOnce(captured.completed.data);
    const w = mountPanel();
    await flushPromises();

    expect(w.text()).toContain('assistant:pending');
    expect(w.emitted('settled')).toBeUndefined();

    await vi.advanceTimersByTimeAsync(2500);
    await flushPromises();

    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(w.text()).toContain('assistant:completed');
    expect(w.emitted('settled')).toHaveLength(1);
    expect(mockRules).toHaveBeenCalledTimes(1);
    expect(states['import-rule-count'].value).toBe(2);
  });

  it('keeps checking an empty conversation for the opening review, then gives up', async () => {
    const empty = { id: captured.pending.data.id, messages: [] };
    const opening = {
      ...captured.pending.data,
      messages: captured.pending.data.messages.filter(
        (m: { role: string }) => m.role === 'assistant'
      )
    };
    mockGet.mockResolvedValueOnce(empty).mockResolvedValueOnce(opening);
    const w = mountPanel();
    await flushPromises();

    expect(w.text()).not.toContain('assistant:');

    await vi.advanceTimersByTimeAsync(2500);
    await flushPromises();

    expect(w.text()).toContain('assistant:pending');

    mockGet.mockReset().mockResolvedValue(empty);
    w.unmount();
    mountPanel();
    await flushPromises();
    await vi.advanceTimersByTimeAsync(2500 * 10);
    await flushPromises();

    expect(mockGet).toHaveBeenCalledTimes(7);
  });

  it('sends a question to this import and shows the queued reply', async () => {
    mockGet.mockResolvedValueOnce({ id: captured.pending.data.id, messages: [] });
    mockAsk.mockResolvedValue(captured.pending.data.messages[1]);
    mockGet.mockResolvedValueOnce(captured.pending.data);
    const w = mountPanel();
    await flushPromises();

    (w.vm as unknown as { setDraft: (text: string) => void }).setDraft('Skip reversals');
    await w.find('form').trigger('submit');
    await flushPromises();

    expect(mockAsk).toHaveBeenCalledWith(captured.session_id, 'Skip reversals');
    expect(w.text()).toContain('assistant:pending');
  });

  it('refreshes the records a confirmed proposal may have created', async () => {
    mockGet.mockResolvedValue(captured.completed.data);
    const w = mountPanel();
    await flushPromises();

    await w.find('button.changed').trigger('click');
    await flushPromises();

    expect(mockLoadParties).toHaveBeenCalledWith(true);
    expect(mockLoadCategories).toHaveBeenCalledWith(true);
    expect(mockLoadWallets).toHaveBeenCalledWith(true);
    expect(mockGet).toHaveBeenCalledTimes(2);
  });
});
