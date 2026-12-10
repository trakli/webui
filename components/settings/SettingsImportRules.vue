<template>
  <div class="import-rules">
    <p class="import-rules__intro">
      {{
        t(
          'Saved rules help assign transactions to the right person, category or wallet when you import a file.'
        )
      }}
    </p>

    <div v-if="loading" class="import-rules__state">{{ t('Loading...') }}</div>

    <div v-else-if="!rules.length" class="import-rules__empty">
      <BookmarkIcon class="import-rules__empty-icon" aria-hidden="true" />
      <p class="import-rules__empty-title">{{ t('No saved rules yet') }}</p>
      <p class="import-rules__empty-body">
        {{
          t(
            'Add instructions when you import a statement, then choose Remember on the rules you want to keep.'
          )
        }}
      </p>
      <NuxtLink to="/imports" class="import-rules__link">{{ t('Go to imports') }}</NuxtLink>
    </div>

    <ul v-else class="import-rules__list">
      <li v-for="rule in rules" :key="rule.id" class="rule-row" :class="{ 'is-off': !rule.active }">
        <component :is="iconFor(rule)" class="rule-row__icon" aria-hidden="true" />
        <div class="rule-row__main">
          <p class="rule-row__title">
            <template v-if="rule.kind === 'instruction'">{{ rule.instruction }}</template>
            <template v-else-if="rule.kind === 'skip'">
              {{ t('Skip rows matching') }} <code>{{ rule.pattern }}</code>
            </template>
            <template v-else>
              <code>{{ rule.pattern }}</code>
              <ArrowRightIcon class="rule-row__arrow" aria-hidden="true" />
              <strong>{{ targetName(rule) }}</strong>
            </template>
          </p>
          <p class="rule-row__meta">
            {{ kindLabel(rule) }}
            <template v-if="rule.kind !== 'instruction'">
              · {{ t('used {count} times', { count: rule.hits }) }}
            </template>
          </p>
        </div>
        <label class="toggle-switch" :title="rule.active ? t('On') : t('Off')">
          <input
            type="checkbox"
            :checked="rule.active"
            :aria-label="t('Use this rule')"
            @change="toggle(rule)"
          />
          <span class="slider"></span>
        </label>
        <button
          type="button"
          class="rule-row__delete"
          :aria-label="t('Delete rule')"
          @click="remove(rule)"
        >
          <TrashIcon class="rule-row__delete-icon" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowRight as ArrowRightIcon,
  Ban as BanIcon,
  Bookmark as BookmarkIcon,
  Folder as FolderIcon,
  StickyNote as StickyNoteIcon,
  Trash2 as TrashIcon,
  UserRound as UserIcon,
  Wallet as WalletIcon
} from 'lucide-vue-next';
import type { ImportRule } from '~/types/import';
import { api } from '~/services/api';
import { useSharedData } from '@/composables/useSharedData';
import { useNotifications } from '@/composables/useNotifications';

const { t } = useI18n();
const shared = useSharedData();
const { showError } = useNotifications();

const rules = ref<ImportRule[]>([]);
const loading = ref(true);

onMounted(async () => {
  try {
    rules.value = await api.importRules.list();
  } catch {
    showError(t('Could not load import rules'));
  } finally {
    loading.value = false;
  }
});

const iconFor = (rule: ImportRule) =>
  ({
    party_alias: UserIcon,
    category_hint: FolderIcon,
    wallet_hint: WalletIcon,
    skip: BanIcon,
    instruction: StickyNoteIcon
  })[rule.kind];

const kindLabel = (rule: ImportRule) =>
  ({
    party_alias: t('Name on statements'),
    category_hint: t('Category rule'),
    wallet_hint: t('Wallet rule'),
    skip: t('Skipped rows'),
    instruction: t('Saved instruction')
  })[rule.kind];

const targetName = (rule: ImportRule) => {
  const pool =
    rule.target_type === 'party'
      ? shared.parties.value
      : rule.target_type === 'category'
        ? shared.categories.value
        : shared.wallets.value;
  return pool.find((item) => item.id === rule.target_id)?.name ?? t('Deleted item');
};

const toggle = async (rule: ImportRule) => {
  const previous = rule.active;
  rule.active = !previous;
  try {
    await api.importRules.update(rule.id, { active: rule.active });
  } catch {
    rule.active = previous;
    showError(t('Could not update the rule'));
  }
};

const remove = async (rule: ImportRule) => {
  const before = rules.value;
  rules.value = rules.value.filter((r) => r.id !== rule.id);
  try {
    await api.importRules.remove(rule.id);
  } catch {
    rules.value = before;
    showError(t('Could not delete the rule'));
  }
};
</script>

<style lang="scss" scoped>
@use '@/assets/scss/_variables.scss' as *;

.import-rules {
  &__intro {
    margin: 0 0 16px;
    max-width: 640px;
    font-size: $font-size-sm;
    line-height: 1.5;
    color: $text-secondary;
  }

  &__state {
    font-size: $font-size-sm;
    color: $text-muted;
  }

  &__empty {
    display: grid;
    justify-items: center;
    gap: 6px;
    padding: 32px 16px;
    border: 1px dashed $border-medium;
    border-radius: 14px;
    text-align: center;
  }

  &__empty-icon {
    width: 28px;
    height: 28px;
    color: $primary;
  }

  &__empty-title {
    margin: 0;
    font-weight: $font-semibold;
    color: $text-primary;
  }

  &__empty-body {
    margin: 0;
    max-width: 420px;
    font-size: $font-size-sm;
    color: $text-muted;
  }

  &__link {
    margin-top: 6px;
    font-size: $font-size-sm;
    font-weight: $font-semibold;
    color: $primary;
  }

  &__list {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
}

.rule-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid $border-light;
  border-radius: 12px;
  transition: opacity $duration-fast $easing-standard;

  &.is-off {
    opacity: 0.55;
  }

  &__icon {
    width: 18px;
    height: 18px;
    color: $primary;
    flex-shrink: 0;
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: $font-size-sm;
    color: $text-primary;

    code {
      padding: 2px 6px;
      border-radius: 6px;
      background: rgba(var(--color-primary-rgb), 0.08);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
    }
  }

  &__arrow {
    width: 14px;
    height: 14px;
    color: $text-muted;
  }

  &__meta {
    margin: 2px 0 0;
    font-size: 12px;
    color: $text-muted;
  }

  &__delete {
    display: inline-flex;
    padding: 6px;
    border: none;
    border-radius: 8px;
    background: none;
    color: $text-muted;
    cursor: pointer;

    &:hover {
      background: rgba(var(--color-expense-rgb), 0.12);
      color: var(--color-expense);
    }
  }

  &__delete-icon {
    width: 16px;
    height: 16px;
  }
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 22px;
  flex-shrink: 0;

  input {
    opacity: 0;
    width: 0;
    height: 0;

    &:checked + .slider {
      background-color: $primary;
    }

    &:checked + .slider:before {
      transform: translateX(calc(var(--dir-x) * 18px));
    }

    &:focus-visible + .slider {
      box-shadow: 0 0 0 3px rgba(var(--color-primary-rgb), 0.25);
    }
  }

  .slider {
    position: absolute;
    inset: 0;
    cursor: pointer;
    background-color: $border-color;
    transition: 0.2s;
    border-radius: 22px;

    &:before {
      position: absolute;
      content: '';
      height: 16px;
      width: 16px;
      inset-inline-start: 3px;
      bottom: 3px;
      background-color: white;
      transition: 0.2s;
      border-radius: 50%;
    }
  }
}
</style>
