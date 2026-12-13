<template>
  <div class="lt-panel">
    <section>
      <h2 class="lt-h">{{ t('Wallets') }}</h2>
      <NuxtLink
        :to="onLedger ? '/transactions' : '/dashboard'"
        class="lt-node"
        :aria-current="allCurrent ? 'page' : undefined"
      >
        <Layers />
        <span class="lt-name">{{ t('All wallets') }}</span>
        <span class="lt-num">{{ walletAmount(kpis.netWorth, base, locale) }}</span>
      </NuxtLink>
      <NuxtLink
        v-for="wallet in walletRows"
        :key="wallet.id"
        :to="`/transactions?wallet=${wallet.id}`"
        class="lt-node"
        :aria-current="onLedger && scopedWallet === wallet.id ? 'page' : undefined"
        data-testid="ledger-tree-wallet"
      >
        <component :is="wallet.icon" />
        <span class="lt-name">{{ wallet.name }}</span>
        <span class="lt-num">{{ walletAmount(wallet.balance, wallet.currency, locale) }}</span>
      </NuxtLink>
      <BankConnect placement="panel" />
    </section>

    <section v-if="spending.length">
      <h2 class="lt-h">{{ spentHeading }}</h2>
      <NuxtLink v-for="row in spending.slice(0, 8)" :key="row.name" to="/reports" class="lt-cat">
        <span class="lt-name">{{ row.name }}</span>
        <span class="lt-num">{{
          money(row.amount, base, locale, { whole: row.amount >= 1000 })
        }}</span>
        <span class="lt-bar"><i :style="{ width: `${(row.amount / topSpend) * 100}%` }" /></span>
      </NuxtLink>
    </section>

    <section v-if="payees.length">
      <h2 class="lt-h">{{ t('Paid most') }}</h2>
      <NuxtLink v-for="row in payees.slice(0, 4)" :key="row.name" to="/parties" class="lt-cat">
        <span class="lt-name">{{ row.name }}</span>
        <span class="lt-num">{{
          money(row.amount, base, locale, { whole: row.amount >= 1000 })
        }}</span>
      </NuxtLink>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { Banknote, CreditCard, Landmark, Layers, Smartphone, Wallet } from 'lucide-vue-next';
import BankConnect from '@/components/extensions/BankConnect.vue';
import { useLedgerOverview } from '@/composables/useLedgerOverview';
import { useSharedData } from '@/composables/useSharedData';
import { money, walletAmount } from '@/utils/ledgerMoney';

const { t, locale } = useI18n();
const route = useRoute();
const { wallets } = useSharedData();
const { base, kpis, spending, payees, period, span, loadStats } = useLedgerOverview();

const ICONS: Record<string, unknown> = {
  bank: Landmark,
  cash: Banknote,
  credit_card: CreditCard,
  mobile: Smartphone
};

const walletRows = computed(() =>
  (wallets.value ?? []).map((wallet: any) => ({
    id: wallet.id,
    name: wallet.name,
    currency: wallet.currency,
    balance: Number(wallet.balance) || 0,
    icon: ICONS[wallet.type] ?? Wallet
  }))
);

const onLedger = computed(() => route.path === '/transactions');
const scopedWallet = computed(() => Number(route.query.wallet) || null);
const allCurrent = computed(() =>
  onLedger.value ? scopedWallet.value === null : route.path === '/dashboard'
);

const topSpend = computed(() => Math.max(1, ...spending.value.map((row) => row.amount)));

const spentHeading = computed(() => {
  if (period.value === 'month') {
    const month = span.value.start.toLocaleString(locale.value, { month: 'long' });
    return t('Spent in {month}', { month });
  }
  return period.value === 'quarter' ? t('Spent this quarter') : t('Spent this year');
});

onMounted(() => loadStats());
</script>
