import { DEFAULT_LOCALE, DEFAULT_SOURCE_LOCALE, isLocale, type Locale } from './config.ts';

// Query parameters that keep their meaning on the other language's page.
const PRESERVED_QUERY = ['category', 'tag'];

function splitHref(href: string) {
  const index = href.search(/[?#]/);
  return index === -1 ? { pathname: href, suffix: '' } : { pathname: href.slice(0, index), suffix: href.slice(index) };
}

/** True for site pages; false for external URLs, fragments, API routes and files. */
export function isLocalizableHref(href: string): boolean {
  if (!href.startsWith('/') || href.startsWith('//')) return false;
  const { pathname } = splitHref(href);
  if (/^\/(api|_next|images)(\/|$)/.test(pathname)) return false;
  // Any final segment with an extension is a file (/sitemap.xml, /images/a.png).
  return !/\.[A-Za-z0-9]+$/.test(pathname);
}

/** Splits a leading /zh or /en segment from a pathname. */
export function stripLocale(pathname: string): { locale: Locale | null; rest: string } {
  const match = /^\/([^/?#]+)(.*)$/.exec(pathname);
  if (match && isLocale(match[1])) return { locale: match[1], rest: match[2] || '/' };
  return { locale: null, rest: pathname || '/' };
}

/** Prefixes an internal page link with the locale. Other links are returned unchanged. */
export function localizeHref(href: string, locale: Locale): string {
  if (!isLocalizableHref(href)) return href;
  const { pathname, suffix } = splitHref(href);
  const { rest } = stripLocale(pathname);
  return `/${locale}${rest === '/' ? '' : rest}${suffix}`;
}

/** The same page in another language, keeping safe filters and a simple fragment. */
export function switchLocaleHref(pathname: string, search: string, hash: string, target: Locale): string {
  const params = new URLSearchParams(search);
  const kept = new URLSearchParams();
  for (const key of PRESERVED_QUERY) {
    const value = params.get(key);
    if (value) kept.set(key, value);
  }
  const query = kept.toString();
  const fragment = /^#[A-Za-z][\w-]*$/.test(hash) ? hash : '';
  return `${localizeHref(pathname || '/', target)}${query ? `?${query}` : ''}${fragment}`;
}

/**
 * Where to open a record right after an admin creates it. A new record has no translation
 * yet, so it is only readable (and editable) in its source language, whatever the UI language.
 */
export function newRecordPath(kind: 'post' | 'collection', slug: string): string {
  const section = kind === 'post' ? 'blog' : 'projects';
  return `/${DEFAULT_SOURCE_LOCALE[kind]}/${section}/${encodeURIComponent(slug)}`;
}

/**
 * Where a pre-bilingual URL now lives. Interface pages were English. Every article
 * published before the language prefixes was written in Traditional Chinese; new
 * articles only ever get prefixed URLs.
 */
export function legacyRedirectPath(pathname: string): string | null {
  if (/^\/blog\/[^/]+$/.test(pathname)) return `/zh${pathname}`;
  if (/^\/(about|blog|projects|contact)$/.test(pathname) || /^\/projects\/[^/]+$/.test(pathname)) {
    return `/en${pathname}`;
  }
  return null;
}

/**
 * An internal path that matches no route. Next serves the prerendered app/global-not-found
 * page (a complete document with status 404) for it, so invalid locales are rewritten here.
 */
export const UNMATCHED_PATH = '/zh/__not-found__/_';

export type ProxyDecision =
  | { type: 'negotiate' }
  | { type: 'redirect'; pathname: string }
  | { type: 'not-found' }
  | { type: 'next' };

/** What the proxy does with a request path. */
export function proxyDecision(pathname: string): ProxyDecision {
  if (pathname === '/') return { type: 'negotiate' };
  const legacy = legacyRedirectPath(pathname);
  if (legacy) return { type: 'redirect', pathname: legacy };
  // Localized pages, API routes, framework files and assets pass through untouched.
  if (stripLocale(pathname).locale || !isLocalizableHref(pathname)) return { type: 'next' };
  // Any other first segment (/fr, /xx/about) is an unsupported language.
  return { type: 'not-found' };
}

/** Locale for the bare domain: saved choice, then browser preference, then English. */
export function negotiateLocale(cookie: string | undefined, acceptLanguage: string | null): Locale {
  if (isLocale(cookie)) return cookie;
  const ranked = (acceptLanguage ?? '')
    .split(',')
    .map((part, index) => {
      const [tag, ...params] = part.trim().toLowerCase().split(';');
      const q = params.map((p) => /^\s*q=([\d.]+)\s*$/.exec(p)?.[1]).find(Boolean);
      return { tag, q: q === undefined ? 1 : Number(q), index };
    })
    .filter(({ tag, q }) => tag && q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const { tag } of ranked) {
    if (tag === 'zh' || tag.startsWith('zh-')) return 'zh';
    if (tag === 'en' || tag.startsWith('en-')) return 'en';
  }
  return DEFAULT_LOCALE;
}
