import type { ComputedRef, InjectionKey } from 'vue';

export const ACTIONS_BASE: InjectionKey<ComputedRef<string>> = Symbol('chat-actions-base');
