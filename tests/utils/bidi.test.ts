import { describe, expect, it } from 'vitest';
import { money } from '~/utils/ledgerMoney';
import { formatAmount } from '~/utils/currency';
import { isRtl } from '~/utils/bidi';

const LRI = '⁦';
const PDI = '⁩';

describe('amounts in a right to left language', () => {
  it('keeps a negative amount in left to right order inside Arabic text', () => {
    expect(money(-60, 'USD', 'ar')).toBe(`${LRI}-$60.00${PDI}`);
  });

  it('uses Western digits for Arabic', () => {
    expect(money(1234.5, 'USD', 'ar')).toBe(`${LRI}$1,234.50${PDI}`);
    expect(formatAmount('1234.5 USD', { locale: 'ar' })).toBe(`${LRI}1,234.5 $${PDI}`);
  });

  it('leaves left to right languages unchanged', () => {
    expect(money(-60, 'USD', 'en')).toBe('-$60.00');
    expect(money(-60, 'EUR', 'fr')).toBe('-60,00 €');
  });

  it('recognises Arabic with a region', () => {
    expect(isRtl('ar-EG')).toBe(true);
    expect(isRtl('fr')).toBe(false);
  });
});
