<template>
  <div class="lt-panel">
    <section>
      <h2 class="lt-h">{{ t('Budgets') }}</h2>
      <NuxtLink
        to="/budgets"
        class="lt-node"
        :aria-current="route.path === '/budgets' ? 'page' : undefined"
      >
        <Target />
        <span class="lt-name">{{ t('All budgets') }}</span>
        <span class="lt-num">{{ budgets.length }}</span>
      </NuxtLink>
      <NuxtLink
        v-for="budget in budgets"
        :key="budget.id"
        :to="`/budgets/${budget.id}`"
        class="lt-cat"
        :aria-current="openId === String(budget.id) ? 'page' : undefined"
        data-testid="scope-budget"
      >
        <span class="lt-name">{{ budget.name }}</span>
        <span class="lt-num" :class="{ 'lt-tone--failed': used(budget) > 100 }">
          {{ t('{percent}% used', { percent: used(budget) }) }}
        </span>
        <span class="lt-bar">
          <i
            :class="{ 'lt-bar--over': used(budget) > 100 }"
            :style="{ width: `${Math.min(used(budget), 100)}%` }"
          />
        </span>
      </NuxtLink>
      <p v-if="!budgets.length" class="lt-empty">{{ t('No budgets yet') }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { Target } from 'lucide-vue-next';
import type { Budget } from '@/types/budget';
import { useBudgets } from '@/composables/useBudgets';

const { t } = useI18n();
const route = useRoute();
const { budgets, fetchBudgets } = useBudgets();

const openId = computed(() => (route.params.id ? String(route.params.id) : null));
const used = (budget: Budget) => Math.round(budget.progress?.percent_used ?? 0);

onMounted(() => fetchBudgets().catch(() => null));
</script>
