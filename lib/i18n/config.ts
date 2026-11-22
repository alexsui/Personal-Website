// Kept free of Next.js and path-alias imports so node:test can load it directly.
export const locales = ['zh', 'en'] as const;
export type Locale = (typeof locales)[number];

export const LOCALE_COOKIE = 'lang';
export const DEFAULT_LOCALE: Locale = 'en';

// BCP 47 tags for <html lang>, hreflang and JSON-LD inLanguage.
export const htmlLang: Record<Locale, string> = { zh: 'zh-Hant', en: 'en' };
export const ogLocale: Record<Locale, string> = { zh: 'zh_TW', en: 'en_US' };
export const intlLocale: Record<Locale, string> = { zh: 'zh-TW', en: 'en-US' };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'zh' ? 'en' : 'zh';
}

export type ContentKind = 'post' | 'profile' | 'about' | 'collection';

/** Language each kind of record is written in unless its translation overlay declares otherwise. */
export const DEFAULT_SOURCE_LOCALE: Record<ContentKind, Locale> = {
  post: 'zh',
  profile: 'en',
  about: 'en',
  collection: 'en',
};
