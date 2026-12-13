import { describe, it, expect } from 'vitest';
import { currencyName } from '@/utils/currencies';

describe('currencyName', () => {
  it('names a currency in the given language', () => {
    expect(currencyName('USD', 'en')).toBe('US Dollar');
    expect(currencyName('EUR', 'de')).toBe('Euro');
    expect(currencyName('XAF', 'fr')).toBe('franc CFA (BEAC)');
  });

  it('falls back to the English name for a language the runtime cannot name', () => {
    expect(currencyName('XAF', 'not a locale')).toBe('Central African CFA Franc');
  });
});
