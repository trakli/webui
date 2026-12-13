export default defineNuxtPlugin((nuxtApp) => {
  setTransactionLabels((text) => nuxtApp.$i18n.t(text));
});
