import type { Metadata } from 'next';
import type { DbProfile } from './db/types.ts';
import { DEFAULT_LOCALE, htmlLang, locales, ogLocale, type Locale } from './i18n/config.ts';

export const SITE_URL = 'https://samueltoh.dev';
export const PERSON_ID = `${SITE_URL}/about#person`;

/** Absolute URL of a page in a language. `path` is the unprefixed route, such as /blog. */
export function localeUrl(locale: Locale, path: string): string {
  return `${SITE_URL}/${locale}${path === '/' ? '' : path}`;
}

/**
 * hreflang alternates for a page. Only emitted when the page is published in more than
 * one language, and only for those languages, so unavailable versions are never advertised.
 */
export function languageAlternates(path: string, available: readonly Locale[]): Record<string, string> | undefined {
  const published = locales.filter((locale) => available.includes(locale));
  if (published.length < 2) return undefined;
  const languages: Record<string, string> = Object.fromEntries(
    published.map((locale) => [htmlLang[locale], localeUrl(locale, path)])
  );
  // Use the published fallback page itself, never a language-negotiating redirect.
  if (published.includes(DEFAULT_LOCALE)) languages['x-default'] = localeUrl(DEFAULT_LOCALE, path);
  return languages;
}

export function createPersonStructuredData(profile: DbProfile | null) {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: profile?.name ?? 'Samuel Toh',
    alternateName: profile?.chinese_name ?? '杜得人',
    url: `${SITE_URL}/about`,
    image: new URL(profile?.photo_url ?? '/images/profile.jpg', SITE_URL).toString(),
    jobTitle: 'Machine Learning Engineer',
    knowsAbout: ['Recommendation systems', 'Ads ranking', 'AI agents', 'Retrieval-augmented generation', 'LLM evaluation'],
    sameAs: [profile?.social?.github, profile?.social?.linkedin].filter(Boolean) as string[],
  };
}

export function pageTitle(base: string, suffix = 'Samuel Toh') {
  return `${base} · ${suffix}`;
}

export type SocialCard = 'home' | 'ranking' | 'review';

export function socialImage(locale: Locale, card: SocialCard = 'home') {
  return `${SITE_URL}/images/social/${card}-${locale}.png`;
}

export function createPageMetadata({
  locale,
  title,
  description,
  path,
  available,
  siteName,
  image,
  card,
  article,
  absoluteTitle = false,
}: {
  locale: Locale;
  title: string;
  description: string;
  /** Unprefixed route, such as /blog/my-post. */
  path: string;
  /** Languages this page is published in; drives hreflang. */
  available: readonly Locale[];
  siteName: string;
  image?: string;
  card?: SocialCard;
  article?: { publishedTime: string; modifiedTime: string };
  absoluteTitle?: boolean;
}): Metadata {
  const fullTitle = absoluteTitle ? title : pageTitle(title);
  const url = localeUrl(locale, path);
  const images = image
    ? [{ url: image, alt: title }]
    : [{ url: socialImage(locale, card), width: 1200, height: 627, alt: card ? title : siteName }];
  const languages = languageAlternates(path, available);

  return {
    title: absoluteTitle ? { absolute: fullTitle } : fullTitle,
    description,
    alternates: { canonical: url, ...(languages ? { languages } : {}) },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName,
      locale: ogLocale[locale],
      ...(languages
        ? { alternateLocale: locales.filter((l) => l !== locale && available.includes(l)).map((l) => ogLocale[l]) }
        : {}),
      images,
      ...(article
        ? { type: 'article' as const, ...article, authors: ['Samuel Toh'] }
        : { type: 'website' as const }),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images,
    },
  };
}

/** Metadata for a language version that is not published: never indexed, no alternates. */
export function unavailableMetadata(title: string): Metadata {
  return { title: pageTitle(title), robots: { index: false, follow: true } };
}
