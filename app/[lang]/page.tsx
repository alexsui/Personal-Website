import Hero from '@/components/layout/Hero';
import PreviewList from '@/components/blog/PreviewList';
import TranslationNotice from '@/components/admin/TranslationNotice';
import { getPosts } from '@/lib/db/posts';
import { getCollections } from '@/lib/db/collections';
import { getPhotosByCollection, getPhotoUrl, getCollectionPhotoCount, getPhotoById } from '@/lib/db/photos';
import { getProfile } from '@/lib/db/profile';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { getOverlays } from '@/lib/i18n/overlay-store';
import { homeLocales } from '@/lib/i18n/availability';
import {
  localizeCollection,
  localizePost,
  localizeProfile,
  translationNotice,
  type LocalizedCollection,
  type LocalizedPost,
} from '@/lib/i18n/translations';
import { resolveLocale, type LangParams } from '@/lib/i18n/route';
import { languageAlternates, localeUrl } from '@/lib/seo';
import type { DbProfile } from '@/lib/db/types';
import type { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: LangParams }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const profile = await getProfile().catch(() => null);
  const available = homeLocales(profile, getOverlays());
  if (!available.includes(locale)) return { robots: { index: false, follow: true } };
  const languages = languageAlternates('/', available);
  return { alternates: { canonical: localeUrl(locale, '/'), ...(languages ? { languages } : {}) } };
}

// Shown only when the database has no profile row yet.
const defaultProfile: DbProfile = {
  id: '',
  name: 'Samuel Toh',
  chinese_name: '杜得人',
  bio: 'My background is in recommendation systems research. I later worked on AI agents for legal research and document review. I’m now a Machine Learning Engineer at momo, working on candidate retrieval and ranking for the ads recommendation system.\n\nI write about what I’m working on, what I’m learning, and the questions I’m still figuring out.\n\nOutside of work, I enjoy photographing landscapes, streets, and people.',
  photo_url: '/images/profile.jpg',
  email: '',
  social: {},
  cta: { label: 'About me', href: '/about' },
  highlights: [],
  updated_at: '',
};

export default async function HomePage({ params }: { params: LangParams }) {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  const overlays = getOverlays();
  const [posts, collections, dbProfile, selectedPhoto] = await Promise.all([
    getPosts(),
    getCollections(),
    getProfile(),
    getPhotoById('61855eb8-95e2-43a6-b894-e9fabb402d96'),
  ]);

  const latestPosts = posts
    .map((post) => localizePost(post, overlays.posts.get(post.id), locale))
    .filter((post): post is LocalizedPost => post !== null)
    .slice(0, 2);
  const localizedCollections = collections
    .map((collection) => localizeCollection(collection, overlays.collections.get(collection.id), locale))
    .filter((collection): collection is LocalizedCollection => collection !== null);

  const selectedCollection = localizedCollections.find((c) => c.source.id === selectedPhoto?.collection_id);
  const featuredPhoto = selectedPhoto && selectedCollection ? {
    src: getPhotoUrl(selectedPhoto),
    href: `/${locale}/projects/${selectedCollection.source.slug}`,
    alt: dict.home.featuredAlt,
    title: dict.home.featuredTitle,
    location: selectedCollection.location,
  } : undefined;
  const previewCollections = localizedCollections.filter((c) => c.source.id !== selectedCollection?.source.id).slice(0, 2);

  // Resolve cover URLs and photo counts for each collection
  const collectionPreviews = await Promise.all(
    previewCollections.map(async (c) => {
      const [photos, photoCount] = await Promise.all([
        getPhotosByCollection(c.source.id),
        getCollectionPhotoCount(c.source.id),
      ]);

      // Use the cover photo if set, otherwise use the first photo
      const coverPhoto = c.source.cover_photo_id
        ? photos.find((p) => p.id === c.source.cover_photo_id) ?? photos[0]
        : photos[0];

      const coverUrl = coverPhoto
        ? getPhotoUrl(coverPhoto)
        : '/images/placeholder.jpg';

      return {
        slug: c.source.slug,
        title: c.title,
        location: c.location,
        coverUrl,
        photoCount,
      };
    })
  );

  const profile = dbProfile ?? defaultProfile;
  const view = localizeProfile(profile, dbProfile ? overlays.profile : null, locale);

  return (
    <>
      <Hero
        profile={profile}
        view={view}
        locale={locale}
        dict={dict}
        adminNotice={dbProfile && <TranslationNotice notice={translationNotice('profile', dbProfile, overlays.profile)} />}
      />
      <div className="h-px bg-border dark:bg-border-dark" />
      <section className="container py-20">
        <PreviewList posts={latestPosts} collections={collectionPreviews} featuredPhoto={featuredPhoto} locale={locale} dict={dict} />
      </section>
    </>
  );
}
