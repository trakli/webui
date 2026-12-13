<template>
  <div class="icb" :class="{ 'icb--undone': state === 'undone' }">
    <div class="icb__head">
      <Undo2 v-if="state === 'undone'" :size="14" aria-hidden="true" />
      <Check v-else :size="14" aria-hidden="true" />
      {{
        state === 'undone'
          ? t('Undid changes to {count} rows', { count: restored }, restored)
          : t('Changed {count} rows', { count: block.changed }, block.changed)
      }}
    </div>
    <ul v-if="lines.length && !rows.length && state !== 'undone'" class="icb__list">
      <li v-for="line in lines" :key="line">{{ line }}</li>
    </ul>
    <ol v-if="rows.length && state !== 'undone'" class="icb__rows">
      <li v-for="row in visibleRows" :key="row.id" class="icb__row">
        <div class="icb__row-head">
          <span class="icb__row-date">{{ row.date }}</span>
          <span class="icb__row-desc">{{ row.description }}</span>
          <span class="icb__row-amount" :class="{ 'is-in': row.type === 'income' }">
            {{ row.type === 'income' ? '+' : '-' }}{{ formatAmount(row.amount) }}
          </span>
        </div>
        <div v-for="change in row.changes" :key="change.field" class="icb__diff">
          <span class="icb__field">{{ fieldLabel(change.field) }}</span>
          <template v-if="change.field === 'skip'">
            <span class="icb__to">{{ change.to ? t('Skipped') : t('Included') }}</span>
          </template>
          <template v-else>
            <span class="icb__from">{{ shown(change.field, change.from) }}</span>
            <ArrowRight :size="11" aria-hidden="true" />
            <span class="icb__to">{{ shown(change.field, change.to) }}</span>
          </template>
        </div>
      </li>
    </ol>
    <button
      v-if="state !== 'undone' && (rows.length > COLLAPSED || hidden > 0)"
      type="button"
      class="icb__more"
      :disabled="rows.length <= COLLAPSED"
      @click="expanded = !expanded"
    >
      <span v-if="rows.length > COLLAPSED">
        {{ expanded ? t('Show fewer') : t('Show all') }}
      </span>
      <span v-if="hidden > 0 && (expanded || rows.length <= COLLAPSED)" class="icb__hidden">
        {{ t('and {count} more', { count: hidden }, hidden) }}
      </span>
    </button>
    <p v-if="kept" class="icb__note">
      {{ t('{count} rows you edited afterwards were left as they are.', { count: kept }, kept) }}
    </p>
    <p v-if="failure" class="icb__note icb__note--bad">{{ failure }}</p>
    <div v-if="state === 'applied'" class="icb__actions">
      <button
        v-if="block.reply_id != null"
        type="button"
        class="icb__btn"
        :disabled="busy"
        @click="undo"
      >
        <Undo2 :size="13" aria-hidden="true" />{{ t('Undo') }}
      </button>
      <button
        v-if="block.rule && !remembered"
        type="button"
        class="icb__btn"
        :disabled="busy"
        @click="remember"
      >
        <Bookmark :size="13" aria-hidden="true" />{{ t('Remember for next time') }}
      </button>
      <span v-if="remembered" class="icb__done">
        <BookmarkCheck :size="13" aria-hidden="true" />{{ t('Saved as a rule') }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowRight, Bookmark, BookmarkCheck, Check, Undo2 } from 'lucide-vue-next';
import type { ChatBlock } from '@/services/api/aiApi';
import type { ImportRuleInput } from '@/types/import';
import { importsApi } from '@/services/api/importsApi';
import { importRulesApi } from '@/services/api/importRulesApi';
import { extractApiErrors } from '@/utils/apiErrors';

type ChangedRow = {
  id: string;
  date: string | null;
  description: string | null;
  amount: number | null;
  currency: string | null;
  type: string | null;
  changes: {
    field: string;
    from: string | number | boolean | null;
    to: string | number | boolean | null;
  }[];
};

const props = defineProps<{
  block: ChatBlock & {
    import_session_id: number;
    reply_id?: number;
    change?: number;
    changed: number;
    set?: Record<string, string | number | boolean>;
    rule?: ImportRuleInput;
    rows?: ChangedRow[];
  };
}>();
const emit = defineEmits<{ changed: [] }>();

const COLLAPSED = 3;
const expanded = ref(false);
const rows = computed(() => props.block.rows ?? []);
const visibleRows = computed(() => (expanded.value ? rows.value : rows.value.slice(0, COLLAPSED)));
const hidden = computed(() => (rows.value.length ? props.block.changed - rows.value.length : 0));

const FIELD_LABELS: Record<string, string> = {
  party: 'Party',
  category: 'Category',
  wallet: 'Wallet',
  type: 'Type',
  date: 'Date',
  amount: 'Amount',
  description: 'Description',
  skip: 'Status'
};
const fieldLabel = (field: string) => t(FIELD_LABELS[field] ?? field);
const formatAmount = (amount: number | null) =>
  amount == null ? '' : Math.abs(amount).toLocaleString();
const shown = (field: string, value: string | number | boolean | null) => {
  if (value === null || value === '') return t('None');
  if (field === 'type') return t(value === 'income' ? 'Income' : 'Expense');
  if (field === 'amount') return formatAmount(Number(value));
  return String(value);
};

const { t } = useI18n();

const state = ref<'applied' | 'undone'>('applied');
const busy = ref(false);
const remembered = ref(false);
const ruleCount = useState<number | null>('import-rule-count', () => null);
const restored = ref(0);
const kept = ref(0);
const failure = ref('');

const lines = computed(() => {
  const set = props.block.set ?? {};
  const out: string[] = [];
  if (set.party) out.push(t('Party set to {name}', { name: set.party }));
  if (set.category) out.push(t('Category set to {name}', { name: set.category }));
  if (set.wallet) out.push(t('Wallet set to {name}', { name: set.wallet }));
  if (set.skip === true) out.push(t('Skipped'));
  if (set.skip === false) out.push(t('No longer skipped'));
  if (set.type) out.push(t(set.type === 'income' ? 'Marked as income' : 'Marked as expense'));
  if (set.date) out.push(t('Date set to {date}', { date: set.date }));
  if (set.amount != null) out.push(t('Amount set to {amount}', { amount: set.amount }));
  if (set.description) out.push(t('Description changed'));
  return out;
});

const undo = async () => {
  busy.value = true;
  failure.value = '';
  try {
    const result = await importsApi.undoChange(
      props.block.import_session_id,
      props.block.reply_id!,
      props.block.change!
    );
    restored.value = result.restored.length;
    kept.value = result.kept.length;
    state.value = 'undone';
    emit('changed');
  } catch (err) {
    failure.value = extractApiErrors(err);
  } finally {
    busy.value = false;
  }
};

const remember = async () => {
  if (!props.block.rule) return;
  busy.value = true;
  failure.value = '';
  try {
    await importRulesApi.create(props.block.rule);
    remembered.value = true;
    if (ruleCount.value !== null) ruleCount.value += 1;
  } catch (err) {
    failure.value = extractApiErrors(err);
  } finally {
    busy.value = false;
  }
};
</script>

<style scoped>
.icb {
  border: 1px solid var(--ledger-line);
  border-radius: var(--ledger-r);
  background: var(--ledger-surface);
  overflow: hidden;
  font-size: 12px;
}

.icb__head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: var(--ledger-surface-2);
  font-weight: 600;
  color: var(--ledger-ink);
}

.icb__head svg {
  color: var(--ledger-brand-text);
}

.icb--undone .icb__head svg {
  color: var(--ledger-ink-3);
}

.icb__list {
  margin: 0;
  padding: 8px 10px 8px 26px;
  color: var(--ledger-ink-2);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.icb__rows {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--ledger-line);
}

.icb__row {
  padding: 7px 10px;
  border-bottom: 1px solid var(--ledger-line);
}

.icb__row:last-child {
  border-bottom: 0;
}

.icb__row-head {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 8px;
}

.icb__row-date {
  font-family: var(--ledger-mono);
  font-size: 11px;
  color: var(--ledger-ink-3);
}

.icb__row-desc {
  overflow: hidden;
  color: var(--ledger-ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icb__row-amount {
  font-family: var(--ledger-mono);
  color: var(--ledger-ink-2);
}

.icb__row-amount.is-in {
  color: var(--ledger-income);
}

.icb__diff {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  margin-top: 3px;
  color: var(--ledger-ink-2);
}

.icb__field {
  min-width: 64px;
  color: var(--ledger-ink-3);
}

.icb__from {
  color: var(--ledger-ink-3);
  text-decoration: line-through;
}

.icb__to {
  color: var(--ledger-ink);
  font-weight: 500;
}

.icb__more {
  width: 100%;
  padding: 6px 10px;
  border: 0;
  border-top: 1px solid var(--ledger-line);
  background: none;
  color: var(--ledger-brand-text);
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.icb__more {
  display: flex;
  gap: 8px;
}

.icb__hidden {
  color: var(--ledger-ink-3);
}

.icb__more:disabled {
  color: var(--ledger-ink-3);
  cursor: default;
}

.icb__note {
  margin: 0;
  padding: 0 10px 8px;
  color: var(--ledger-ink-3);
}

.icb__note--bad {
  color: var(--ledger-expense);
}

.icb__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-top: 1px solid var(--ledger-line);
}

.icb__btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--ledger-line);
  border-radius: var(--ledger-r-sm);
  background: var(--ledger-surface);
  color: var(--ledger-ink);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

.icb__btn:hover:not(:disabled) {
  background: var(--ledger-surface-2);
}

.icb__btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.icb__done {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--ledger-brand-text);
  font-weight: 500;
}
</style>
