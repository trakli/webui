import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { ref } from 'vue';
import LedgerRail from '@/components/ledger/LedgerRail.vue';

const space = ref<Record<string, unknown> | null>(null);
const isOwner = ref(false);
let path = '/dashboard';

vi.stubGlobal('useActiveSpace', () => ({ space, isOwner }));
const registered: Record<string, unknown> = {};
vi.stubGlobal('useExtensionSlots', () => ({
  resolveComponent: (key: string) => registered[key] ?? null
}));
vi.stubGlobal('useRoute', () => ({ path, query: {}, params: {} }));

const NuxtLink = {
  props: ['to'],
  template: '<a :href="to" v-bind="$attrs"><slot /></a>'
};

const mountRail = () => mount(LedgerRail, { global: { stubs: { NuxtLink } } });

afterEach(() => {
  delete registered['cloud.rail.upgrade'];
  space.value = null;
  path = '/dashboard';
});

describe('LedgerRail', () => {
  it('lists the personal screens, with Shared spaces reachable', () => {
    const keys = mountRail()
      .findAll('[data-rail]')
      .map((link) => link.attributes('data-rail'));
    expect(keys).toEqual([
      'overview',
      'ask',
      'ledger',
      'wallets',
      'reports',
      'budgets',
      'people',
      'imports',
      'shared',
      'settings'
    ]);
  });

  it('marks the assistant as current on the discussions page too', () => {
    path = '/assistant';
    const ask = mountRail().find('[data-rail="ask"]');
    expect(ask.attributes('aria-current')).toBe('page');
  });

  it('shows only what a shared space supports, plus its members', () => {
    space.value = { id: 1, slug: 'family', name: 'Family' };
    const keys = mountRail()
      .findAll('[data-rail]')
      .map((link) => link.attributes('data-rail'));
    expect(keys).toContain('members');
    expect(keys).not.toContain('people');
    expect(keys).not.toContain('shared');
  });

  it('offers an upgrade on a personal account when a plan provider adds one', () => {
    registered['cloud.rail.upgrade'] = { template: '<a href="/billing">Upgrade</a>' };
    const upgrade = mountRail().find('[data-rail="upgrade"]');
    expect(upgrade.exists()).toBe(true);
    expect(upgrade.attributes('href')).toBe('/billing');
  });

  it('offers no upgrade without a plan provider or inside a shared space', () => {
    expect(mountRail().find('[data-rail="upgrade"]').exists()).toBe(false);
    registered['cloud.rail.upgrade'] = { template: '<a href="/billing">Upgrade</a>' };
    space.value = { slug: 'home' };
    expect(mountRail().find('[data-rail="upgrade"]').exists()).toBe(false);
  });

  it('closes the More menu on a click elsewhere or Escape', async () => {
    const rail = mount(LedgerRail, { global: { stubs: { NuxtLink } }, attachTo: document.body });
    const more = rail.find('[aria-expanded]');

    await more.trigger('click');
    expect(rail.find('[role="menu"]').exists()).toBe(true);
    document.body.click();
    await rail.vm.$nextTick();
    expect(rail.find('[role="menu"]').exists()).toBe(false);

    await more.trigger('click');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await rail.vm.$nextTick();
    expect(rail.find('[role="menu"]').exists()).toBe(false);
    rail.unmount();
  });
});
