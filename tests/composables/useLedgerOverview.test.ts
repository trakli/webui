import { describe, it, expect, vi, beforeEach } from 'vitest';
import { computed } from 'vue';
import statsResponse from '../fixtures/statsResponse.json';
import expensePage from '../fixtures/expenseTransactionsPage.json';
import { useLedgerOverview } from '~/composables/useLedgerOverview';

const statsFetch = vi.fn();
const transactionsFetch = vi.fn();

vi.mock('~/services/api', () => ({
  api: {
    stats: { fetch: (...args: unknown[]) => statsFetch(...args) },
    transactions: { fetchAll: (...args: unknown[]) => transactionsFetch(...args) }
  }
}));

vi.mock('~/composables/useSharedData', () => ({
  useSharedData: () => ({
    getDefaultCurrency: computed(() => expensePage.data[0].wallet.currency),
    loadConfigurations: async () => ({})
  })
}));

vi.mock('~/utils/auth', () => ({ checkAuth: () => true }));

describe('useLedgerOverview', () => {
  beforeEach(() => {
    statsFetch.mockReset().mockResolvedValue(statsResponse);
    transactionsFetch.mockReset().mockResolvedValue(expensePage);
  });

  it('sends one set of requests when several panels load at once', async () => {
    const panels = [useLedgerOverview(), useLedgerOverview(), useLedgerOverview()];

    await Promise.all(panels.flatMap((panel) => [panel.loadStats(), panel.loadDetail()]));

    expect(statsFetch).toHaveBeenCalledTimes(2);
    expect(transactionsFetch).toHaveBeenCalledTimes(1);
    expect(panels[2].stats.value).toEqual(statsResponse.data);
  });

  it('loads again when asked to', async () => {
    const overview = useLedgerOverview();
    await overview.loadStats();
    statsFetch.mockClear();

    await overview.loadStats(true);

    expect(statsFetch).toHaveBeenCalledTimes(2);
  });
});
