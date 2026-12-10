<template>
  <div class="lt-panel">
    <section>
      <h2 class="lt-h">{{ t('Manage') }}</h2>
      <NuxtLink
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        class="lt-node"
        :aria-current="route.path === item.to ? 'page' : undefined"
        data-testid="scope-manage"
      >
        <component :is="item.icon" />
        <span class="lt-name">{{ t(item.label) }}</span>
        <span class="lt-num">{{ item.count }}</span>
      </NuxtLink>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { Folder, Tag, Users, Wallet } from 'lucide-vue-next';
import { useSharedData } from '@/composables/useSharedData';

const { t } = useI18n();
const route = useRoute();
const shared = useSharedData();

const items = computed(() => [
  { to: '/categories', label: 'Categories', icon: Tag, count: shared.categories.value.length },
  { to: '/parties', label: 'People', icon: Users, count: shared.parties.value.length },
  { to: '/groups', label: 'Groups', icon: Folder, count: shared.groups.value.length },
  { to: '/wallets', label: 'Wallets', icon: Wallet, count: shared.wallets.value.length }
]);

onMounted(() => {
  for (const load of [
    shared.loadCategories,
    shared.loadParties,
    shared.loadGroups,
    shared.loadWallets
  ]) {
    Promise.resolve(load()).catch(() => null);
  }
});
</script>
