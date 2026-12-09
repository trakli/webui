<template>
  <section class="conversation">
    <header class="chat-header">
      <div class="header-left">
        <slot name="title">
          <h2 class="chat-title">{{ title }}</h2>
        </slot>
      </div>
      <div class="header-actions">
        <slot name="actions" />
      </div>
    </header>

    <div ref="chatWindow" class="chat-window">
      <ChatMessageList
        v-if="messages.length"
        :messages="messages"
        :session-id="sessionId"
        @reload="$emit('reload')"
        @open-canvas="(payload: CanvasOpen) => $emit('open-canvas', payload)"
        @send-message="(text: string) => $emit('send-message', text)"
      />
      <slot v-else name="empty" />
    </div>

    <div class="composer-dock">
      <ChatComposer
        ref="composerEl"
        :model-value="modelValue"
        :disabled="disabled"
        :attachable="attachable"
        :placeholder="placeholder"
        @update:model-value="(value: string) => $emit('update:modelValue', value)"
        @submit="$emit('submit')"
        @attach="(files: File[]) => $emit('attach', files)"
      />
    </div>
    <slot name="footer" />
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { ChatBlock, ChatMessage } from '@/services/api/aiApi';
import ChatComposer from '@/components/ai/ChatComposer.vue';
import ChatMessageList from '@/components/ai/ChatMessageList.vue';

withDefaults(
  defineProps<{
    messages: ChatMessage[];
    modelValue: string;
    title?: string;
    sessionId?: number;
    disabled?: boolean;
    attachable?: boolean;
    placeholder?: string;
  }>(),
  { title: '', sessionId: undefined, disabled: false, attachable: true, placeholder: undefined }
);

type CanvasOpen = { canvas: ChatBlock; messageId: number };

defineEmits<{
  'update:modelValue': [value: string];
  submit: [];
  attach: [files: File[]];
  reload: [];
  'open-canvas': [payload: CanvasOpen];
  'send-message': [text: string];
}>();

const chatWindow = ref<HTMLElement | null>(null);
const composerEl = ref<InstanceType<typeof ChatComposer> | null>(null);

defineExpose({ chatWindow, composerEl });
</script>

<style lang="scss" scoped>
@use '@/assets/scss/_variables.scss' as *;

.conversation {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  width: 100%;
  background: var(--ledger-bg);

  > .chat-header,
  > .chat-window,
  > .composer-dock {
    position: relative;
    z-index: 1;
  }
}

/* Matches CanvasPanel's header so the chat and canvas titles always line up. */
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing-2;
  min-height: 52px;
  padding: 0 $spacing-4;
  border-bottom: 1px solid $border-light;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: $spacing-2;
  min-width: 0;
}

.chat-title,
:slotted(.chat-title) {
  margin: 0;
  font-size: $font-size-base;
  font-weight: $font-medium;
  color: $text-secondary;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: $spacing-1;
  flex-shrink: 0;
}

/* Ghost buttons: they recede until hovered so they don't compete with the chat. */
:slotted(.header-icon-btn) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: $text-muted;
  cursor: pointer;
  transition: $transition-base;

  &:hover {
    background: $primary-light;
    color: $primary;
  }
}

/* Full-width scroll area, but the messages stay centered/readable via responsive
   side padding, so the header divider reads as one clean full-width rule. */
.chat-window {
  flex: 1;
  overflow-y: auto;
  padding: $spacing-4 max(#{$spacing-3}, calc((100% - 768px) / 2));
  display: flex;
  flex-direction: column;
  gap: $spacing-3;
  min-height: 0;
}

.composer-dock {
  width: min(768px, calc(100% - #{$spacing-3} * 2));
  margin: 0 auto $spacing-3;
  border: 1px solid $border-light;
  border-radius: 16px;
  overflow: hidden;
  background: $bg-white;
  box-shadow: $elevation-2;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;

  &:focus-within {
    border-color: $primary;
    box-shadow:
      0 0 0 3px rgba(var(--color-primary-rgb), 0.1),
      $elevation-2;
  }

  :deep(.composer-shell) {
    border-top: none;
    background: transparent;
  }

  :deep(.chat-input) {
    border: none;
    background: transparent;
    min-height: 46px;

    &:focus {
      background: transparent;
      box-shadow: none;
    }
  }
}
</style>
