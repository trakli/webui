import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSharedData } from '~/composables/useSharedData';

const { calls, empty } = vi.hoisted(() => {
  const calls = vi.fn();
  const empty = (name: string) => () => {
    calls(name);
    return Promise.resolve({ data: [] });
  };
  return { calls, empty };
});

vi.mock('~/utils/auth', () => ({ checkAuth: () => true }));
vi.mock('~/services/api', () => ({
  api: {
    categories: { fetchByType: (type: string) => empty(`categories:${type}`)() },
    parties: { fetchAll: empty('parties') },
    wallets: { fetchAll: empty('wallets') },
    groups: { fetchAll: empty('groups') },
    configurations: { fetchAll: empty('configurations') }
  }
}));

describe('useSharedData', () => {
  beforeEach(() => {
    useSharedData().clearAllData();
    calls.mockClear();
  });

  it('does not fetch an account with no parties or wallets again on every load', async () => {
    const shared = useSharedData();

    await shared.loadAllData();
    await shared.loadAllData();

    expect(calls.mock.calls.filter(([name]) => name === 'parties')).toHaveLength(1);
    expect(calls.mock.calls.filter(([name]) => name === 'wallets')).toHaveLength(1);
  });

  it('fetches again when asked to reload', async () => {
    const shared = useSharedData();

    await shared.loadAllData();
    await shared.loadAllData(true);

    expect(calls.mock.calls.filter(([name]) => name === 'parties')).toHaveLength(2);
  });
});
