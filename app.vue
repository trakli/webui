<template>
  <NuxtLayout :key="layoutKey">
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup>
import { onMounted } from 'vue';
import { useTheme } from '~/composables/useTheme';

const route = useRoute();
const layoutKey = computed(() => route.meta.layout || 'default');

const { initTheme } = useTheme();

const i18nHead = useLocaleHead({ dir: true, lang: true, seo: false });
useHead(() => ({
  htmlAttrs: {
    lang: i18nHead.value.htmlAttrs?.lang,
    dir: i18nHead.value.htmlAttrs?.dir,
    'data-design': 'ledger'
  }
}));

onMounted(() => {
  initTheme();
});
</script>

<style lang="scss">
html {
  --dir-x: 1;
}

html[dir='rtl'] {
  --dir-x: -1;
}

/* SVG text anchors flip with the page direction, which pushes chart axis labels onto the plot. */
html[dir='rtl'] svg {
  direction: ltr;
}

/* Arabic letters join; any letter spacing pulls them apart. */
html:lang(ar) * {
  letter-spacing: 0 !important;
}

html[dir='rtl'] {
  .lucide-chevron-right,
  .lucide-chevron-left,
  .lucide-chevrons-right,
  .lucide-chevrons-left,
  .lucide-arrow-right,
  .lucide-arrow-left,
  .lucide-arrow-up-right,
  .lucide-arrow-down-left,
  .lucide-corner-down-left,
  .lucide-log-out,
  .lucide-log-in,
  .lucide-send,
  .lucide-send-horizontal,
  .lucide-undo-2,
  .lucide-redo-2 {
    transform: scaleX(-1);
  }
}

html,
body {
  margin: 0;
  padding: 0;
  height: 100%;
}

#__nuxt {
  height: 100%;
}

.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow-x: hidden;
  overflow-y: hidden;
  position: relative;
}
</style>
