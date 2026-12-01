import { describe, it, expect } from 'vitest';
import { scopePanelFor } from '~/utils/scopePanel';

describe('scopePanelFor', () => {
  it('gives settings and imports their own panel', () => {
    expect(scopePanelFor('/settings')).toBe('settings');
    expect(scopePanelFor('/imports')).toBe('imports');
  });

  it('keeps the money panel on ledger pages', () => {
    expect(scopePanelFor('/dashboard')).toBe('money');
    expect(scopePanelFor('/transactions')).toBe('money');
    expect(scopePanelFor('/wallets')).toBe('money');
  });

  it('shows no panel on pages that need the width', () => {
    expect(scopePanelFor('/notifications')).toBeNull();
    expect(scopePanelFor('/financial-position')).toBeNull();
    expect(scopePanelFor('/holdings/12')).toBeNull();
    expect(scopePanelFor('/reminders')).toBeNull();
  });

  it('matches whole path segments only', () => {
    expect(scopePanelFor('/settings-old')).toBe('money');
  });

  it('lets a page choose its panel or none', () => {
    expect(scopePanelFor('/dashboard', 'imports')).toBe('imports');
    expect(scopePanelFor('/dashboard', false)).toBeNull();
    expect(scopePanelFor('/dashboard', 'unknown')).toBe('money');
  });
});
