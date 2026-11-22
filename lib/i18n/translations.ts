// Pure translation gating. Kept free of Next.js and path-alias imports so node:test can load it.
import type { DbAboutSection, DbCollection, DbPost, DbProfile } from '../db/types.ts';
import { DEFAULT_SOURCE_LOCALE, locales, otherLocale, type ContentKind, type Locale } from './config.ts';
import { hashSource } from './hash.ts';

export type { ContentKind };
export { DEFAULT_SOURCE_LOCALE };

export type OverlayMeta = {
  sourceLocale: Locale;
  sourceHash: string;
  status: 'published' | 'draft';
};

export type PostOverlay = OverlayMeta & { title: string; summary: string; content: string };
export type ProfileOverlay = OverlayMeta & {
  bio: string;
  ctaLabel: string | null;
  highlights: Array<{ text: string; label: string | null }>;
};
export type AboutOverlay = OverlayMeta & {
  title: string;
  subtitle: string | null;
  date_start: string | null;
  date_end: string | null;
  content: Record<string, unknown>;
};
export type CollectionOverlay = OverlayMeta & { title: string; location: string; description: string };


// About content keys holding reader-facing text. Others (logo_url) are shared as-is.
export const ABOUT_TEXT_KEYS = ['bullets', 'location', 'gpa', 'description', 'items'] as const;

function pickAboutText(content: Record<string, unknown> | null | undefined) {
  return Object.fromEntries(
    ABOUT_TEXT_KEYS.filter((key) => content?.[key] !== undefined).map((key) => [key, content![key]])
  );
}

/** The exact source fields each translation is made from; their hash marks freshness. */
export const sourceFields = {
  post: (post: DbPost) => ({ title: post.title, summary: post.summary, content: post.content }),
  profile: (profile: DbProfile) => ({
    bio: profile.bio,
    ctaLabel: profile.cta?.label ?? null,
    highlights: (profile.highlights ?? []).map((h) => ({ text: h.text, label: h.label ?? null })),
  }),
  about: (section: DbAboutSection) => ({
    title: section.title,
    subtitle: section.subtitle,
    date_start: section.date_start,
    date_end: section.date_end,
    content: pickAboutText(section.content),
  }),
  collection: (collection: DbCollection) => ({
    title: collection.title,
    location: collection.location,
    description: collection.description,
  }),
};

type SourceRecord = { post: DbPost; profile: DbProfile; about: DbAboutSection; collection: DbCollection };

export function sourceHashFor<K extends ContentKind>(kind: K, record: SourceRecord[K]): string {
  return hashSource((sourceFields[kind] as (r: SourceRecord[K]) => unknown)(record));
}

export type TranslationState = 'source' | 'fresh' | 'stale' | 'missing' | 'draft';

export function sourceLocaleOf(kind: ContentKind, overlay?: OverlayMeta | null): Locale {
  return overlay?.sourceLocale ?? DEFAULT_SOURCE_LOCALE[kind];
}

export function translationState<K extends ContentKind>(
  kind: K,
  record: SourceRecord[K],
  overlay: OverlayMeta | null | undefined,
  locale: Locale
): TranslationState {
  if (locale === sourceLocaleOf(kind, overlay)) return 'source';
  if (!overlay) return 'missing';
  if (overlay.status !== 'published') return 'draft';
  return overlay.sourceHash === sourceHashFor(kind, record) ? 'fresh' : 'stale';
}

export const isShown = (state: TranslationState) => state === 'source' || state === 'fresh';

/** Locales a record can be read in. Draft posts only ever exist in their source language. */
export function availableLocales<K extends ContentKind>(
  kind: K,
  record: SourceRecord[K],
  overlay: OverlayMeta | null | undefined
): Locale[] {
  return locales.filter((locale) => {
    const state = translationState(kind, record, overlay, locale);
    if (kind === 'post' && (record as DbPost).draft) return state === 'source';
    return isShown(state);
  });
}

// Localized views keep the untouched record in `source` for admin controls.
export type LocalizedPost = {
  source: DbPost;
  locale: Locale;
  sourceLocale: Locale;
  title: string;
  summary: string;
  content: string;
};
export type LocalizedProfile = {
  source: DbProfile;
  locale: Locale;
  bio: string;
  ctaLabel: string | null;
  highlights: Array<{ text: string; label?: string; url?: string }>;
};
export type LocalizedAboutSection = {
  source: DbAboutSection;
  title: string;
  subtitle: string | null;
  date_start: string | null;
  date_end: string | null;
  content: Record<string, unknown>;
};
export type LocalizedCollection = {
  source: DbCollection;
  locale: Locale;
  title: string;
  location: string;
  description: string;
};

export function localizePost(post: DbPost, overlay: PostOverlay | null | undefined, locale: Locale): LocalizedPost | null {
  if (!availableLocales('post', post, overlay).includes(locale)) return null;
  const sourceLocale = sourceLocaleOf('post', overlay);
  const text = locale === sourceLocale ? post : overlay!;
  return { source: post, locale, sourceLocale, title: text.title, summary: text.summary, content: text.content };
}

export function localizeProfile(
  profile: DbProfile,
  overlay: ProfileOverlay | null | undefined,
  locale: Locale
): LocalizedProfile | null {
  const state = translationState('profile', profile, overlay, locale);
  if (!isShown(state)) return null;
  const highlights = (profile.highlights ?? []).map((h, i) => {
    const text = state === 'source' ? h : overlay!.highlights[i];
    return { text: text.text, label: text.label ?? undefined, url: h.url };
  });
  return {
    source: profile,
    locale,
    bio: state === 'source' ? profile.bio : overlay!.bio,
    ctaLabel: state === 'source' ? profile.cta?.label ?? null : overlay!.ctaLabel,
    highlights,
  };
}

export function localizeAboutSection(
  section: DbAboutSection,
  overlay: AboutOverlay | null | undefined,
  locale: Locale
): LocalizedAboutSection | null {
  const state = translationState('about', section, overlay, locale);
  if (!isShown(state)) return null;
  if (state === 'source') {
    return { ...sourceFields.about(section), content: structuredClone(section.content ?? {}), source: section };
  }
  const shared = Object.fromEntries(
    Object.entries(section.content ?? {}).filter(([key]) => !(ABOUT_TEXT_KEYS as readonly string[]).includes(key))
  );
  return {
    source: section,
    title: overlay!.title,
    subtitle: overlay!.subtitle,
    date_start: overlay!.date_start,
    date_end: overlay!.date_end,
    content: structuredClone({ ...shared, ...pickAboutText(overlay!.content) }),
  };
}

export function localizeCollection(
  collection: DbCollection,
  overlay: CollectionOverlay | null | undefined,
  locale: Locale
): LocalizedCollection | null {
  const state = translationState('collection', collection, overlay, locale);
  if (!isShown(state)) return null;
  const text = state === 'source' ? collection : overlay!;
  return { source: collection, locale, title: text.title, location: text.location, description: text.description };
}

/** The About page in a translated language only appears when every section is current. */
export function localizeAbout(
  sections: DbAboutSection[],
  overlays: Map<string, AboutOverlay>,
  locale: Locale
): LocalizedAboutSection[] | null {
  const views = sections.map((s) => localizeAboutSection(s, overlays.get(s.id), locale));
  return views.every(Boolean) ? (views as LocalizedAboutSection[]) : null;
}

const NOTICE: Partial<Record<TranslationState, string>> = {
  missing: 'is missing',
  draft: 'is a draft',
  stale: 'is out of date',
};

/** Admin-only English hint when a record's translation is not shown to readers. */
export function translationNotice<K extends ContentKind>(
  kind: K,
  record: SourceRecord[K],
  overlay: OverlayMeta | null | undefined
): string | null {
  const target = otherLocale(sourceLocaleOf(kind, overlay));
  const problem = NOTICE[translationState(kind, record, overlay, target)];
  return problem
    ? `${target === 'zh' ? 'Chinese' : 'English'} translation ${problem}; readers won’t see that version until it’s refreshed in content/i18n.`
    : null;
}

export { otherLocale };
