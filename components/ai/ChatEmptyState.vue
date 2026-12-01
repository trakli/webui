<template>
  <div class="empty-chat">
    <div class="empty-chat-icon">
      <Sparkles :size="28" />
    </div>
    <h3>{{ heading ?? t('Ask about your finances') }}</h3>
    <p>{{ intro ?? t('Try one of these to get started:') }}</p>
    <div class="suggestions">
      <button
        v-for="item in items"
        :key="item.value"
        class="suggestion"
        @click="$emit('pick', item.value)"
      >
        {{ item.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Sparkles } from 'lucide-vue-next';

const { t } = useI18n();

const props = defineProps<{ heading?: string; intro?: string; prompts?: string[] }>();

defineEmits<{
  (e: 'pick', prompt: string): void;
}>();

const suggestionPrompts = [
  'How much did I spend last month?',
  "What's my biggest spending category?",
  'Show my recent transactions',
  'What wallet has the most money?'
];

const items = computed(() =>
  props.prompts
    ? props.prompts.map((p) => ({ label: p, value: p }))
    : suggestionPrompts.map((p) => ({ label: t(p), value: p }))
);
</script>

<style lang="scss" scoped>
@use '@/assets/scss/_variables.scss' as *;

.empty-chat {
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: $spacing-2;
  text-align: center;
  max-width: 420px;

  h3 {
    margin: 0;
    font-size: $font-size-lg;
    font-weight: $font-semibold;
    color: $text-primary;
  }

  p {
    margin: 0;
    font-size: $font-size-sm;
    color: $text-muted;
  }
}

.empty-chat-icon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: $primary-light;
  color: $primary;
  display: flex;
  align-items: center;
  justify-content: center;
}

.suggestions {
  display: flex;
  flex-wrap: wrap;
  gap: $spacing-2;
  justify-content: center;
  margin-top: $spacing-2;
}

.suggestion {
  background: $bg-gray;
  border: 1px solid $border-light;
  color: $text-primary;
  border-radius: 9999px;
  padding: $spacing-1 $spacing-3;
  font-size: 0.8rem;
  cursor: pointer;
  transition: $transition-base;

  &:hover {
    background: $primary-light;
    color: $primary;
    border-color: $primary-muted;
  }
}
</style>
