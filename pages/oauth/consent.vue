<template>
  <section class="consent">
    <ComponentLoader :is-loading="loading" :has-data="!!request" skeleton-variant="card">
      <template v-if="request">
        <div v-if="leaving" class="state">
          <h1>{{ t('Returning to {name}', { name: request.client.name }) }}</h1>
          <p>{{ t('You can close this page if nothing happens.') }}</p>
        </div>
        <template v-else>
          <span class="eyebrow">{{ t('Connect an app') }}</span>
          <h1>{{ t('Allow {name} to use your Trakli?', { name: request.client.name }) }}</h1>
          <p>{{ t('It will act as you and be able to:') }}</p>
          <ul class="facts">
            <li>{{ t('Read your wallets, transactions, categories and parties.') }}</li>
            <li>{{ t('Record transactions and create wallets.') }}</li>
          </ul>
          <p>{{ t('You can disconnect it at any time in Settings.') }}</p>
          <p v-if="request.redirect_host" class="destination">
            {{ t('After you answer, you return to {host}.', { host: request.redirect_host }) }}
          </p>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <div class="actions">
            <TButton
              variant="secondary"
              :disabled="!!busy"
              :loading="busy === 'deny'"
              :text="t('Deny')"
              @click="answer('deny')"
            />
            <TButton
              :disabled="!!busy"
              :loading="busy === 'approve'"
              :text="t('Allow')"
              @click="answer('approve')"
            />
          </div>
        </template>
      </template>
      <template #empty>
        <div class="state">
          <h1>{{ t('This request has expired') }}</h1>
          <p>
            {{ error || t('Requests last a few minutes and work once.') }}
            {{ t('Start connecting again from the app.') }}
          </p>
          <TButton :text="t('Go to Trakli')" to="/dashboard" />
        </div>
      </template>
    </ComponentLoader>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import TButton from '@/components/TButton.vue';
import ComponentLoader from '@/components/ComponentLoader.vue';
import { extractApiErrors } from '~/utils/apiErrors';

type AuthorizationRequest = {
  id: string;
  client: { id: string; name: string };
  redirect_host: string | null;
  scopes: { id: string; description: string }[];
  expires_at: string;
};

definePageMeta({ layout: 'auth', middleware: 'auth' });

const { t } = useI18n();
const route = useRoute();
const api = useApi();
const id = String(route.query.authorization_request ?? '');
const request = ref<AuthorizationRequest | null>(null);
const loading = ref(true);
const busy = ref<'' | 'approve' | 'deny'>('');
const leaving = ref(false);
const error = ref('');

async function load() {
  loading.value = true;
  try {
    request.value = (
      await api<{ data: AuthorizationRequest }>(`/oauth/authorization-requests/${id}`)
    ).data;
  } catch {
    request.value = null;
  } finally {
    loading.value = false;
  }
}

async function answer(action: 'approve' | 'deny') {
  busy.value = action;
  error.value = '';
  try {
    const { data } = await api<{ data: { redirect_to: string } }>(
      `/oauth/authorization-requests/${id}/${action}`,
      { method: 'POST' }
    );
    leaving.value = true;
    window.location.href = data.redirect_to;
  } catch (cause) {
    error.value = extractApiErrors(cause);
  } finally {
    busy.value = '';
  }
}

onMounted(() => {
  if (id) load();
  else loading.value = false;
});
</script>

<style lang="scss" scoped>
@use '@/assets/scss/_variables.scss' as *;

.consent {
  width: min(100%, 32rem);
  margin: $spacing-8 auto;
  padding: $spacing-8;
  background: $bg-white;
  border: 1px solid $border-light;
  border-radius: $radius-xl;
  box-shadow: $elevation-2;
  color: $text-primary;

  @media (max-width: $breakpoint-sm) {
    margin: $spacing-4 auto;
    padding: $spacing-5;
  }

  h1 {
    margin: $spacing-2 0;
    font-size: $font-size-2xl;
  }

  p {
    margin: 0 0 $spacing-3;
    color: $text-secondary;
    line-height: 1.6;
  }
}

.eyebrow {
  display: inline-block;
  padding: 0 $spacing-3;
  border-radius: $radius-md;
  background: $primary-light;
  color: $primary-dark;
  font-size: $font-size-xs;
  font-weight: $font-semibold;
}

.facts {
  margin: 0 0 $spacing-4;
  padding-inline-start: $spacing-5;
  color: $text-secondary;

  li {
    margin-bottom: $spacing-1;
  }
}

.destination {
  font-size: $font-size-sm;
}

.error {
  color: $error-color !important;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: $spacing-3;
  margin-top: $spacing-5;

  :deep(.button) {
    width: auto;
  }

  @media (max-width: $breakpoint-sm) {
    flex-direction: column-reverse;

    :deep(.button) {
      width: 100%;
    }
  }
}

.state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: $spacing-2;
}
</style>
