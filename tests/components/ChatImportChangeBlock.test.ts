import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import ChatImportChangeBlock from '@/components/ai/blocks/ChatImportChangeBlock.vue';
import captured from '../fixtures/importChange.json';

const states: Record<string, ReturnType<typeof ref>> = {};
vi.stubGlobal('useState', (key: string, init?: () => unknown) => {
  if (!states[key]) states[key] = ref(init ? init() : null);
  return states[key];
});

const mockUndo = vi.fn();
const mockCreateRule = vi.fn();
vi.mock('@/services/api/importsApi', () => ({
  importsApi: { undoChange: (...a: unknown[]) => mockUndo(...a) }
}));
vi.mock('@/services/api/importRulesApi', () => ({
  importRulesApi: { create: (...a: unknown[]) => mockCreateRule(...a) }
}));

const mountBlock = () =>
  mount(ChatImportChangeBlock, { props: { block: captured.block as never } });

describe('ChatImportChangeBlock', () => {
  beforeEach(() => vi.clearAllMocks());

  it('summarises what the assistant changed when it did not list the rows', () => {
    const { rows: _rows, ...block } = captured.block;
    const w = mount(ChatImportChangeBlock, { props: { block: block as never } });
    expect(w.text()).toContain('Changed 2 rows');
    expect(w.text()).toContain('Party set to John Mbah');
    expect(w.find('.icb__more').exists()).toBe(false);
  });

  it('undoes the change and says which rows were kept', async () => {
    mockUndo.mockResolvedValue(captured.undo.data);
    const w = mountBlock();

    await w
      .findAll('button')
      .find((b) => b.text() === 'Undo')!
      .trigger('click');
    await flushPromises();

    expect(mockUndo).toHaveBeenCalledWith(
      captured.block.import_session_id,
      captured.block.reply_id,
      captured.block.change
    );
    expect(w.text()).toContain('Undid changes to 1 rows');
    expect(w.text()).toContain('1 rows you edited afterwards were left as they are.');
    expect(w.findAll('button')).toHaveLength(0);
    expect(w.emitted('changed')).toHaveLength(1);
  });

  it('offers no undo for an edit made outside a reply', () => {
    const { reply_id: _reply, change: _change, ...block } = captured.block;
    const w = mount(ChatImportChangeBlock, { props: { block: block as never } });
    expect(w.findAll('button').map((b) => b.text())).toEqual(['Remember for next time']);
  });

  it('saves the offered rule as it came from the assistant', async () => {
    mockCreateRule.mockResolvedValue({ id: 1, ...captured.block.rule });
    const w = mountBlock();

    await w
      .findAll('button')
      .find((b) => b.text() === 'Remember for next time')!
      .trigger('click');
    await flushPromises();

    expect(mockCreateRule).toHaveBeenCalledWith(captured.block.rule);
    expect(w.text()).toContain('Saved as a rule');
  });

  it('shows the server message when the undo is refused', async () => {
    mockUndo.mockRejectedValue({ response: { _data: captured.undo_refused.body } });
    const w = mountBlock();

    await w
      .findAll('button')
      .find((b) => b.text() === 'Undo')!
      .trigger('click');
    await flushPromises();

    expect(w.text()).toContain(captured.undo_refused.body.message);
  });

  it('shows each changed row with what it was and what it became', () => {
    const w = mount(ChatImportChangeBlock, { props: { block: captured.block as never } });

    const rows = w.findAll('.icb__row');
    expect(rows).toHaveLength(captured.block.rows.length);
    const first = captured.block.rows[0];
    expect(rows[0].find('.icb__row-desc').text()).toBe(first.description);
    expect(rows[0].find('.icb__from').text()).toBe(first.changes[0].from);
    expect(rows[0].find('.icb__to').text()).toBe(first.changes[0].to);
    expect(w.find('.icb__list').exists()).toBe(false);
  });

  it('keeps long changes short until asked', async () => {
    const row = captured.block.rows[0];
    const rows = Array.from({ length: 5 }, (_, i) => ({ ...row, id: `${row.id}-${i}` }));
    const w = mount(ChatImportChangeBlock, {
      props: { block: { ...captured.block, rows, changed: 7 } as never }
    });

    expect(w.findAll('.icb__row')).toHaveLength(3);
    await w.find('.icb__more').trigger('click');
    expect(w.findAll('.icb__row')).toHaveLength(5);
    expect(w.find('.icb__hidden').text()).toBe('and 2 more');
  });
});
