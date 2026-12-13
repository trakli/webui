<template>
  <button
    v-if="mode === 'sheet' && !open"
    type="button"
    class="ia-launcher"
    :aria-label="t('Fix this import with the assistant')"
    @click="open = true"
  >
    <MessageCircle :size="22" aria-hidden="true" />
  </button>

  <ChatConversation
    v-if="mode === 'panel' || open"
    ref="conversation"
    v-model="input"
    class="ia"
    :class="`ia--${mode}`"
    :aria-label="t('Import assistant')"
    :messages="messages"
    :title="fileName"
    :disabled="sending"
    :attachable="false"
    :placeholder="t('Ask about this import')"
    @submit="submit"
    @reload="afterAction"
    @send-message="sendText"
  >
    <template v-if="mode === 'sheet'" #actions>
      <button type="button" class="header-icon-btn" :title="t('Close')" @click="open = false">
        <ChevronDown :size="16" />
      </button>
    </template>

    <template #empty>
      <ChatEmptyState
        :heading="t('Fix this import by asking')"
        :intro="t('Tell me what is wrong in the preview and I will change the rows.')"
        :prompts="examples"
        @pick="setDraft"
      />
    </template>

    <template #footer>
      <p class="ia__hint">
        {{ t('Works on this import only. Nothing is saved until you import.') }}
      </p>
    </template>
  </ChatConversation>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue';
import { ChevronDown, MessageCircle } from 'lucide-vue-next';
import type { ChatMessage } from '~/services/api/aiApi';
import type { ImportConversationMessage } from '~/types/import';
import { importsApi } from '~/services/api/importsApi';
import { importRulesApi } from '~/services/api/importRulesApi';
import { ACTIONS_BASE } from '~/utils/chatActions';
import { useSharedData } from '~/composables/useSharedData';
import { useNotifications } from '~/composables/useNotifications';
import { extractApiErrors } from '~/utils/apiErrors';
import ChatConversation from '~/components/ai/ChatConversation.vue';
import ChatEmptyState from '~/components/ai/ChatEmptyState.vue';

const POLL_MS = 2500;
const OPENING_CHECKS = 6;

const props = withDefaults(
  defineProps<{
    importSessionId: number;
    fileName: string;
    mode?: 'panel' | 'sheet';
  }>(),
  { mode: 'panel' }
);
const emit = defineEmits<{ settled: [] }>();

const { t } = useI18n();
const { showError } = useNotifications();
const open = ref(false);
const input = ref('');
const sending = ref(false);
const conversation = ref<InstanceType<typeof ChatConversation> | null>(null);
const replies = ref<ImportConversationMessage[]>([]);
const messages = computed(() => replies.value as unknown as ChatMessage[]);
const examples = computed(() => [
  t('AMANDA K MOMO is my party Amanda Kemajou'),
  t('Skip every row that starts with REVERSAL'),
  t('Everything from CARREFOUR is groceries')
]);

provide(
  ACTIONS_BASE,
  computed(() => `/import/sessions/${props.importSessionId}`)
);

let timer: ReturnType<typeof setTimeout> | null = null;
let openingChecks = 0;
const waiting = () =>
  replies.value.some((m) => m.role === 'assistant' && ['pending', 'processing'].includes(m.status));

const scrollToEnd = () =>
  nextTick(() => {
    const el = conversation.value?.chatWindow;
    if (el) el.scrollTop = el.scrollHeight;
  });

function stop() {
  if (timer) clearTimeout(timer);
  timer = null;
}

async function load() {
  stop();
  const sessionId = props.importSessionId;
  const wasWaiting = waiting();
  const before = replies.value.length;
  let loaded: ImportConversationMessage[];
  try {
    loaded = (await importsApi.getConversation(sessionId)).messages;
  } catch {
    if (sessionId === props.importSessionId && (wasWaiting || replies.value.length === 0)) {
      timer = setTimeout(load, POLL_MS);
    }
    return;
  }
  if (sessionId !== props.importSessionId) return;
  replies.value = loaded;
  if (replies.value.length !== before) scrollToEnd();
  const awaitingOpening = replies.value.length === 0 && openingChecks++ < OPENING_CHECKS;
  if (waiting() || awaitingOpening) {
    timer = setTimeout(load, POLL_MS);
  } else if (wasWaiting) {
    scrollToEnd();
    emit('settled');
    refreshRuleCount();
  }
}

async function sendText(text: string) {
  if (!text.trim() || sending.value) return false;
  sending.value = true;
  try {
    await importsApi.ask(props.importSessionId, text.trim());
  } catch (err) {
    showError(t('Message not sent'), extractApiErrors(err));
    return false;
  } finally {
    sending.value = false;
  }
  await load();
  return true;
}

async function submit() {
  const text = input.value;
  input.value = '';
  if (!(await sendText(text)) && !input.value) input.value = text;
}

const shared = useSharedData();
const ruleCount = useState<number | null>('import-rule-count', () => null);

async function refreshRuleCount() {
  try {
    ruleCount.value = (await importRulesApi.list()).length;
  } catch {
    // The sidebar keeps its last count.
  }
}

async function afterAction() {
  await Promise.allSettled([
    shared.loadParties(true),
    shared.loadCategories(true),
    shared.loadWallets(true)
  ]);
  await load();
  emit('settled');
}

function setDraft(text: string) {
  input.value = text;
  open.value = true;
}

watch(
  () => props.importSessionId,
  () => {
    replies.value = [];
    openingChecks = 0;
    load();
  }
);
onMounted(load);
onBeforeUnmount(stop);

defineExpose({ setDraft });
</script>

<style scoped>
.ia--panel {
  flex: 1;
}

.ia--sheet {
  position: fixed;
  inset-inline-end: 16px;
  bottom: 0;
  z-index: 60;
  width: min(440px, calc(100vw - 32px));
  height: min(640px, 80vh);
  border: 1px solid var(--ledger-line);
  border-bottom: 0;
  border-radius: var(--ledger-r-lg) var(--ledger-r-lg) 0 0;
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

@media (max-width: 767px) {
  .ia--sheet {
    inset-inline-end: 0;
    inset-inline-start: 0;
    width: auto;
    height: 85vh;
  }
}

.ia__hint {
  margin: -4px 0 10px;
  color: var(--ledger-ink-3);
  font-size: 11px;
  text-align: center;
}

.ia-launcher {
  position: fixed;
  inset-inline-end: 20px;
  bottom: 44px;
  z-index: 60;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 0;
  border-radius: 50%;
  background: var(--ledger-brand);
  color: var(--ledger-on-brand);
  box-shadow: var(--shadow-md);
  cursor: pointer;
}
</style>
