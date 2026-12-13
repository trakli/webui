import { describe, it, expect } from 'vitest';
import { scopePanelFor } from '~/utils/scopePanel';

describe('scopePanelFor', () => {
  it('gives settings and imports their own panel', () => {
    expect(scopePanelFor('/settings')).toBe('settings');
    expect(scopePanelFor('/imports')).toBe('imports');
  });

  it('gives budgets, the lists you manage and shared spaces their own panel', () => {
    expect(scopePanelFor('/budgets')).toBe('budgets');
    expect(scopePanelFor('/budgets/4')).toBe('budgets');
    expect(scopePanelFor('/categories')).toBe('manage');
    expect(scopePanelFor('/parties')).toBe('manage');
    expect(scopePanelFor('/groups')).toBe('manage');
    expect(scopePanelFor('/workspaces')).toBe('spaces');
    expect(scopePanelFor('/workspaces/family')).toBe('spaces');
    expect(scopePanelFor('/people')).toBe('spaces');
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
    expect(scopePanelFor('/assistant')).toBeNull();
    expect(scopePanelFor('/home')).toBeNull();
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
