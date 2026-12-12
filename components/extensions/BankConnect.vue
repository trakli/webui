<template>
  <component :is="connect" v-if="connect && !space" :placement="placement" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useActiveSpace } from '~/composables/useActiveSpace';
import { useExtensionSlots } from '~/composables/useExtensionSlots';

defineProps<{ placement: 'overview' | 'header' | 'panel' | 'imports' }>();

const { space } = useActiveSpace();
const { resolveComponent } = useExtensionSlots();
const connect = computed(() => resolveComponent('bank.connect'));
</script>
