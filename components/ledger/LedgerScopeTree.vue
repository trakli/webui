<template>
  <aside v-if="panel" class="lt" :aria-label="label">
    <component :is="component" />
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import MoneyPanel from './scope/MoneyPanel.vue';
import SettingsPanel from './scope/SettingsPanel.vue';
import ImportsPanel from './scope/ImportsPanel.vue';
import BudgetsPanel from './scope/BudgetsPanel.vue';
import ManagePanel from './scope/ManagePanel.vue';
import SpacesPanel from './scope/SpacesPanel.vue';
import { scopePanelFor } from '@/utils/scopePanel';

const { t } = useI18n();
const route = useRoute();

const panel = computed(() => scopePanelFor(route.path, route.meta.scope));

const component = computed(() => {
  if (panel.value === 'settings') return SettingsPanel;
  if (panel.value === 'imports') return ImportsPanel;
  if (panel.value === 'budgets') return BudgetsPanel;
  if (panel.value === 'manage') return ManagePanel;
  if (panel.value === 'spaces') return SpacesPanel;
  return MoneyPanel;
});

const label = computed(() => {
  if (panel.value === 'settings') return t('Settings sections');
  if (panel.value === 'imports') return t('Imports');
  if (panel.value === 'budgets') return t('Budgets');
  if (panel.value === 'manage') return t('Manage');
  if (panel.value === 'spaces') return t('Shared spaces');
  return t('Wallets and spending');
});
</script>

<style scoped>
.lt {
  border-inline-end: 1px solid var(--ledger-line);
  overflow: auto;
  padding: 14px 10px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  font-size: 13px;
  width: 232px;
  flex: none;
  background: var(--ledger-bg);
}

:deep(.lt-panel) {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

:deep(.lt-sub) {
  display: block;
  font-size: 11px;
  font-weight: 400;
  color: var(--ledger-ink-3);
}

:deep(.lt-node--two) {
  align-items: flex-start;
}

:deep(.lt-node--two svg) {
  margin-top: 2px;
}

:deep(.lt-tone--review) {
  color: var(--ledger-orange-text);
}

:deep(.lt-tone--done) {
  color: var(--ledger-brand-text);
}

:deep(.lt-tone--failed) {
  color: var(--ledger-expense);
}

:deep(.lt-tone--progress) {
  animation: lt-spin 1s linear infinite;
}

:deep(.lt-empty) {
  margin: 0;
  padding: 4px 6px;
  font-size: 12px;
  color: var(--ledger-ink-3);
}

@keyframes lt-spin {
  to {
    transform: rotate(360deg);
  }
}

:deep(.lt-h) {
  margin: 0 0 4px;
  padding: 0 6px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--ledger-ink-3);
}

:deep(.lt-node) {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px;
  border-radius: var(--ledger-r-sm);
  color: var(--ledger-ink-2);
  text-decoration: none;
}

:deep(.lt-node:hover),
:deep(.lt-cat:hover) {
  background: var(--ledger-surface-2);
}

:deep(.lt-node[aria-current='page']),
:deep(.lt-cat[aria-current='page']) {
  background: var(--ledger-surface);
  box-shadow: inset 0 0 0 1px var(--ledger-line);
  color: var(--ledger-ink);
  font-weight: 600;
}

:deep(.lt-node svg) {
  width: 15px;
  height: 15px;
  flex: none;
}

:deep(.lt-name) {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.lt-num) {
  margin-inline-start: auto;
  font-family: var(--ledger-mono);
  font-size: 12px;
  color: var(--ledger-ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

:deep(.lt-cat) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 8px;
  padding: 5px 6px;
  border-radius: var(--ledger-r-sm);
  font-size: 12.5px;
  color: var(--ledger-ink-2);
  text-decoration: none;
}

:deep(.lt-bar) {
  grid-column: 1 / -1;
  height: 3px;
  background: var(--ledger-surface-3);
  border-radius: 2px;
  overflow: hidden;
}

:deep(.lt-bar i) {
  display: block;
  height: 100%;
  background: var(--ledger-brand);
}

:deep(.lt-bar i.lt-bar--over) {
  background: var(--ledger-expense);
}
</style>
