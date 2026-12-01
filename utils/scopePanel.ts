export type ScopePanelId = 'money' | 'settings' | 'imports';

const PANELS: ScopePanelId[] = ['money', 'settings', 'imports'];

const BY_PREFIX: [string, ScopePanelId | null][] = [
  ['/settings', 'settings'],
  ['/imports', 'imports'],
  ['/notifications', null],
  ['/financial-position', null],
  ['/holdings', null],
  ['/reminders', null]
];

export function scopePanelFor(path: string, metaScope?: unknown): ScopePanelId | null {
  if (metaScope === null || metaScope === false) return null;
  if (typeof metaScope === 'string' && (PANELS as string[]).includes(metaScope)) {
    return metaScope as ScopePanelId;
  }
  for (const [prefix, panel] of BY_PREFIX) {
    if (path === prefix || path.startsWith(`${prefix}/`)) return panel;
  }
  return 'money';
}
