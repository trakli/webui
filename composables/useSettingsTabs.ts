import { computed, markRaw } from 'vue';
import type { Component } from 'vue';
import { Bell, Bot, FileInput, Globe, Puzzle, Sun, User, Wallet } from 'lucide-vue-next';
import { integrationIcon } from '~/utils/integrationIcon';
import { useExtensionSlots } from '~/composables/useExtensionSlots';

export type SettingsGroup = 'account' | 'preferences' | 'money' | 'connections';

export interface SettingsTab {
  id: string;
  label: string;
  icon: Component;
  group: SettingsGroup;
}

export const SETTINGS_GROUPS: { id: SettingsGroup; label: string }[] = [
  { id: 'account', label: 'Account' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'money', label: 'Money' },
  { id: 'connections', label: 'Connections' }
];

export const useSettingsTabs = () => {
  const { t } = useI18n();
  const { contributionsFor, resolveComponent } = useExtensionSlots();
  const pluginTabs = contributionsFor('settings.tabs');

  const tabs = computed<SettingsTab[]>(() => [
    { id: 'account', label: t('Account'), icon: markRaw(User), group: 'account' },
    { id: 'general', label: t('General'), icon: markRaw(Globe), group: 'preferences' },
    { id: 'display', label: t('Display'), icon: markRaw(Sun), group: 'preferences' },
    { id: 'notifications', label: t('Notifications'), icon: markRaw(Bell), group: 'preferences' },
    { id: 'wallets', label: t('Wallets'), icon: markRaw(Wallet), group: 'money' },
    { id: 'import-rules', label: t('Import rules'), icon: markRaw(FileInput), group: 'money' },
    {
      id: 'connections',
      label: t('Connected AI clients'),
      icon: markRaw(Bot),
      group: 'connections'
    },
    { id: 'integrations', label: t('Integrations'), icon: markRaw(Puzzle), group: 'connections' },
    ...pluginTabs.value.flatMap((contribution) => {
      const tab = contribution.ui.tab;
      if (!tab) return [];
      return [
        {
          id: tab.key,
          label: t(tab.title),
          icon: markRaw(integrationIcon(contribution.integration.icon)),
          group: 'connections' as const
        }
      ];
    })
  ]);

  return { tabs, pluginTabs, resolveComponent };
};
