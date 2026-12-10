const RTL_LANGUAGES = ['ar'];

export function isRtl(locale: string | undefined): boolean {
  return !!locale && RTL_LANGUAGES.includes(locale.split('-')[0].toLowerCase());
}

export function numberLocale(locale: string): string {
  return isRtl(locale) ? 'en' : locale;
}

/** Wraps text in Unicode isolation marks so an amount keeps its left to right order inside right to left text. */
export function isolateLtr(text: string): string {
  return `⁦${text}⁩`;
}

export function pageIsRtl(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
}
