<template>
  <div class="lt-panel">
    <section>
      <h2 class="lt-h">{{ t('Recent imports') }}</h2>
      <NuxtLink
        :to="{ path: '/imports', query: { new: 1 } }"
        class="lt-node"
        :aria-current="onImports && openId === null ? 'page' : undefined"
      >
        <Upload />
        <span class="lt-name">{{ t('New import') }}</span>
      </NuxtLink>
      <NuxtLink
        v-for="session in recent"
        :key="session.id"
        :to="{ path: '/imports', query: { session: session.id } }"
        class="lt-node lt-node--two"
        :aria-current="openId === session.id ? 'page' : undefined"
        data-testid="scope-import"
      >
        <component :is="statusOf(session).icon" :class="`lt-tone--${statusOf(session).tone}`" />
        <span class="lt-name">
          {{ session.file_name }}
          <small class="lt-sub">{{ statusOf(session).label }}</small>
        </span>
        <span v-if="rowCount(session) !== null" class="lt-num">{{ rowCount(session) }}</span>
      </NuxtLink>
      <p v-if="!recent.length" class="lt-empty">{{ t('No imports yet') }}</p>
    </section>

    <section>
      <h2 class="lt-h">{{ t('Saved rules') }}</h2>
      <NuxtLink :to="{ path: '/settings', query: { tab: 'import-rules' } }" class="lt-node">
        <BookmarkCheck />
        <span class="lt-name">{{ t('Import rules') }}</span>
        <span v-if="ruleCount !== null" class="lt-num">{{ ruleCount }}</span>
      </NuxtLink>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { BookmarkCheck, CircleAlert, CircleCheck, Clock, Loader2, Upload } from 'lucide-vue-next';
import type { ImportSession } from '@/types/import';
import { importsApi } from '@/services/api/importsApi';
import { importRulesApi } from '@/services/api/importRulesApi';

const RECENT = 8;
const IN_PROGRESS = ['analyzing', 'extracting', 'enriching', 'checking'];

const { t } = useI18n();
const route = useRoute();
const onImports = computed(() => route.path === '/imports');
const sessions = useState<ImportSession[]>('import-sessions', () => []);
const ruleCount = useState<number | null>('import-rule-count', () => null);

const recent = computed(() => sessions.value.slice(0, RECENT));
const openId = useState<number | null>('import-open-id', () => null);

const statusOf = (session: ImportSession) => {
  if (session.status === 'ready') return { label: t('Needs review'), tone: 'review', icon: Clock };
  if (IN_PROGRESS.includes(session.status)) {
    return { label: t('Analyzing'), tone: 'progress', icon: Loader2 };
  }
  if (session.status === 'confirmed') {
    return { label: t('Imported'), tone: 'done', icon: CircleCheck };
  }
  if (session.status === 'failed') return { label: t('Failed'), tone: 'failed', icon: CircleAlert };
  return { label: t('Expired'), tone: 'muted', icon: Clock };
};

const rowCount = (session: ImportSession): number | null => {
  const total = session.metadata?.total_suggestions;
  if (typeof total === 'number') return total;
  return Array.isArray(session.suggestions) ? session.suggestions.length : null;
};

const load = async () => {
  const [list, rules] = await Promise.allSettled([importsApi.getSessions(), importRulesApi.list()]);
  if (list.status === 'fulfilled') sessions.value = list.value;
  if (rules.status === 'fulfilled') ruleCount.value = rules.value.length;
};

onMounted(load);
watch(openId, load);
</script>
