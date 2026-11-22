// Which language versions of each page exist. Pages, hreflang and the sitemap all use
// these functions so they can never disagree. Pure, for node:test.
import type { MetadataRoute } from 'next';
import type { DbAboutSection, DbCollection, DbPost, DbProfile } from '../db/types.ts';
import { locales, type Locale } from './config.ts';
import type { OverlayIndex } from './overlay-store.ts';
import { availableLocales, localizeAbout } from './translations.ts';
import { languageAlternates, localeUrl } from '../seo.ts';

/** Home needs the profile introduction; without a profile row only the English fallback exists. */
export function homeLocales(profile: DbProfile | null, overlays: OverlayIndex): Locale[] {
  return profile ? availableLocales('profile', profile, overlays.profile) : ['en'];
}

export function aboutLocales(sections: DbAboutSection[], overlays: OverlayIndex): Locale[] {
  return locales.filter((locale) => localizeAbout(sections, overlays.about, locale) !== null);
}

export const postLocales = (post: DbPost, overlays: OverlayIndex) =>
  availableLocales('post', post, overlays.posts.get(post.id));

export const collectionLocales = (collection: DbCollection, overlays: OverlayIndex) =>
  availableLocales('collection', collection, overlays.collections.get(collection.id));

/** Interface-only listing pages exist in every language. */
export const LISTING_LOCALES: readonly Locale[] = locales;

type Entry = MetadataRoute.Sitemap[number];

function entries(path: string, available: readonly Locale[], rest: Omit<Entry, 'url' | 'alternates'>): Entry[] {
  const languages = languageAlternates(path, available);
  return locales
    .filter((locale) => available.includes(locale))
    .map((locale) => ({ url: localeUrl(locale, path), ...rest, ...(languages ? { alternates: { languages } } : {}) }));
}

const time = (value: string | undefined | null) => (value ? new Date(value) : new Date());

export function buildSitemap({
  posts,
  collections,
  profile,
  about,
  overlays,
}: {
  posts: DbPost[];
  collections: DbCollection[];
  profile: DbProfile | null;
  about: DbAboutSection[];
  overlays: OverlayIndex;
}): MetadataRoute.Sitemap {
  const published = posts.filter((post) => !post.draft);
  const latestPost = time(published[0]?.updated_at);
  const latestCollection = time(collections[0]?.updated_at);
  const profileDate = time(profile?.updated_at);
  const home = new Date(Math.max(profileDate.getTime(), latestPost.getTime(), latestCollection.getTime()));

  return [
    ...entries('/', homeLocales(profile, overlays), { lastModified: home, changeFrequency: 'weekly', priority: 1 }),
    ...entries('/about', aboutLocales(about, overlays), { lastModified: profileDate, changeFrequency: 'monthly', priority: 0.9 }),
    ...entries('/blog', LISTING_LOCALES, { lastModified: latestPost, changeFrequency: 'weekly', priority: 0.8 }),
    ...entries('/projects', LISTING_LOCALES, { lastModified: latestCollection, changeFrequency: 'weekly', priority: 0.8 }),
    ...entries('/contact', LISTING_LOCALES, { lastModified: profileDate, changeFrequency: 'monthly', priority: 0.5 }),
    ...published.flatMap((post) =>
      entries(`/blog/${post.slug}`, postLocales(post, overlays), {
        lastModified: time(post.updated_at),
        changeFrequency: 'monthly',
        priority: 0.7,
      })
    ),
    ...collections.flatMap((collection) =>
      entries(`/projects/${collection.slug}`, collectionLocales(collection, overlays), {
        lastModified: time(collection.updated_at),
        changeFrequency: 'monthly',
        priority: 0.7,
      })
    ),
  ];
}
