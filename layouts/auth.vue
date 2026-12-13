<script setup>
import { Wallet, UsersRound, MessageCircle } from 'lucide-vue-next';
import LedgerLogo from '@/components/ledger/LedgerLogo.vue';
import ThemeToggleButton from '@/components/ThemeToggleButton.vue';

const { t } = useI18n();
</script>

<template>
  <main class="auth">
    <aside class="auth-aside">
      <img
        src="/images/sign-in.webp"
        alt=""
        width="1086"
        height="1448"
        class="auth-photo"
        fetchpriority="high"
      />
      <NuxtLink to="/" class="auth-aside-logo" aria-label="Trakli">
        <LedgerLogo />
      </NuxtLink>
      <div class="auth-pitch">
        <h2>{{ t('Know where your money goes, in every wallet and currency.') }}</h2>
        <ul>
          <li><Wallet />{{ t('Cash, bank and mobile money in one place.') }}</li>
          <li><UsersRound />{{ t('Budget together with family or housemates.') }}</li>
          <li><MessageCircle />{{ t('Ask about your money in plain words.') }}</li>
        </ul>
      </div>
    </aside>

    <section class="auth-main">
      <div class="auth-theme">
        <ClientOnly>
          <ThemeToggleButton />
        </ClientOnly>
      </div>
      <slot />
    </section>
  </main>
</template>

<style lang="scss" scoped>
.auth {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--ledger-surface, var(--color-bg-white));
  font-family: var(--ledger-font, inherit);
}

.auth-aside {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 2rem;
  overflow: hidden;
  padding: 2.5rem;
  background: #0c1410;
  color: #d8e6dd;
  --ledger-logo-g: #ffffff;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background:
      linear-gradient(to bottom, rgba(12, 20, 16, 0.55), transparent 22%),
      linear-gradient(to top, #0c1410 6%, rgba(12, 20, 16, 0.7) 40%, transparent 68%);
  }
}

.auth-photo {
  position: absolute;
  inset: 0;
  z-index: -2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 25%;
}

.auth-aside-logo :deep(.ledger-logo) {
  height: 28px;
}

.auth-pitch {
  display: grid;
  gap: 1.5rem;
  max-width: 30rem;

  h2 {
    margin: 0;
    color: #ffffff;
    font-size: 1.9rem;
    line-height: 1.2;
    font-weight: 650;
    text-wrap: balance;
  }

  ul {
    display: grid;
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
    font-size: 0.95rem;
  }

  li :deep(svg) {
    flex: none;
    width: 18px;
    height: 18px;
    margin-top: 2px;
    color: #ff9500;
  }
}

.auth-main {
  position: relative;
  display: grid;
  place-items: center;
  padding: 2rem 1rem;
}

.auth-theme {
  position: absolute;
  top: 1rem;
  inset-inline-end: 1rem;
}

@media (max-width: 899px) {
  .auth {
    grid-template-columns: minmax(0, 1fr);
  }

  .auth-aside {
    display: none;
  }

  .auth-main {
    align-items: start;
    padding: 4rem 1rem 2rem;
  }
}
</style>
