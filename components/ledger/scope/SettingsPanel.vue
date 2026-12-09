<template>
  <div class="lt-panel">
    <section v-for="group in groups" :key="group.id">
      <h2 class="lt-h">{{ t(group.label) }}</h2>
      <NuxtLink
        v-for="tab in group.tabs"
        :key="tab.id"
        :to="{ path: '/settings', query: { tab: tab.id } }"
        class="lt-node"
        :aria-current="activeTab === tab.id ? 'page' : undefined"
      >
        <component :is="tab.icon" />
        <span class="lt-name">{{ tab.label }}</span>
      </NuxtLink>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { SETTINGS_GROUPS, useSettingsTabs } from '@/composables/useSettingsTabs';
import { selectedSettingsTab } from '@/utils/settingsTabs';

const { t } = useI18n();
const route = useRoute();
const { tabs } = useSettingsTabs();

const groups = computed(() =>
  SETTINGS_GROUPS.map((group) => ({
    ...group,
    tabs: tabs.value.filter((tab) => tab.group === group.id)
  })).filter((group) => group.tabs.length)
);

const activeTab = computed(() =>
  selectedSettingsTab(
    route.query,
    tabs.value.map((tab) => tab.id)
  )
);
</script>
