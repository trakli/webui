<template>
  <div class="lt-panel">
    <section>
      <h2 class="lt-h">{{ t('Shared spaces') }}</h2>
      <NuxtLink
        to="/workspaces"
        class="lt-node"
        :aria-current="route.path === '/workspaces' ? 'page' : undefined"
      >
        <UsersRound />
        <span class="lt-name">{{ t('All spaces') }}</span>
        <span class="lt-num">{{ workspaces.length }}</span>
      </NuxtLink>
      <NuxtLink
        v-for="space in workspaces"
        :key="space.slug"
        :to="`/workspaces/${space.slug}`"
        class="lt-node"
        :aria-current="route.params.slug === space.slug ? 'page' : undefined"
        data-testid="scope-space"
      >
        <Users />
        <span class="lt-name">{{ space.name }}</span>
      </NuxtLink>
      <p v-if="!workspaces.length" class="lt-empty">{{ t('No shared spaces yet') }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { Users, UsersRound } from 'lucide-vue-next';
import { useWorkspaces } from '@/composables/useWorkspaces';

const { t } = useI18n();
const route = useRoute();
const { workspaces, load } = useWorkspaces();

onMounted(() => load().catch(() => null));
</script>
