import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
import BankConnect from '@/components/extensions/BankConnect.vue';

const space = ref<Record<string, unknown> | null>(null);
const registered: Record<string, unknown> = {};

vi.mock('~/composables/useActiveSpace', () => ({ useActiveSpace: () => ({ space }) }));
vi.mock('~/composables/useExtensionSlots', () => ({
  useExtensionSlots: () => ({ resolveComponent: (key: string) => registered[key] ?? null })
}));

const Connect = defineComponent({
  props: { placement: { type: String, required: true } },
  setup: (props) => () => h('button', { 'data-placement': props.placement }, 'Connect bank')
});

afterEach(() => {
  delete registered['bank.connect'];
  space.value = null;
});

describe('BankConnect', () => {
  it('shows the installed bank layer button where it is placed', () => {
    registered['bank.connect'] = Connect;
    const button = mount(BankConnect, { props: { placement: 'imports' } }).find('button');
    expect(button.text()).toBe('Connect bank');
    expect(button.attributes('data-placement')).toBe('imports');
  });

  it('shows nothing without a bank layer or inside a shared space', () => {
    expect(mount(BankConnect, { props: { placement: 'header' } }).html()).not.toContain('button');
    registered['bank.connect'] = Connect;
    space.value = { slug: 'home' };
    expect(mount(BankConnect, { props: { placement: 'header' } }).html()).not.toContain('button');
  });
});
