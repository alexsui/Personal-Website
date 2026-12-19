import { photoAlt } from '@/lib/i18n/photo-alt';
import { getCollectionBySlug, getAllCollectionSlugs } from '@/lib/db/collections';
import { getPhotosByCollection, getPhotoUrl } from '@/lib/db/photos';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import DeletablePhoto from '@/components/admin/DeletablePhoto';
import AuthGate from '@/components/admin/AuthGate';
import EditCollectionButton from '@/components/admin/EditCollectionButton';
import PhotoUploader from '@/components/admin/PhotoUploader';
import TranslationNotice from '@/components/admin/TranslationNotice';
import TranslationUnavailable from '@/components/i18n/TranslationUnavailable';
import { createPageMetadata, unavailableMetadata } from '@/lib/seo';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { formatDateRange } from '@/lib/i18n/format';
import { getOverlays } from '@/lib/i18n/overlay-store';
import { collectionLocales } from '@/lib/i18n/availability';
import { localizeCollection, sourceLocaleOf, translationNotice } from '@/lib/i18n/translations';
import { resolveLocale } from '@/lib/i18n/route';
import type { Metadata } from 'next';

export const revalidate = 60;
export const dynamicParams = true;

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const dict = getDictionary(locale);
  const source = await getCollectionBySlug(slug);
  if (!source) return { title: dict.meta.notFoundTitle, robots: { index: false, follow: false } };

  const overlays = getOverlays();
  const collection = localizeCollection(source, overlays.collections.get(source.id), locale);
  if (!collection) return unavailableMetadata(dict.meta.unavailableTitle);

  const photos = await getPhotosByCollection(source.id);
  const cover = photos.find((photo) => photo.id === source.cover_photo_id) ?? photos[0];
  return createPageMetadata({
    locale,
    title: dict.meta.albumTitle(collection.title),
    description: collection.description || dict.meta.albumDescription(collection.location),
    path: `/projects/${source.slug}`,
    available: collectionLocales(source, overlays),
    siteName: dict.siteName,
    image: cover ? getPhotoUrl(cover) : undefined,
  });
}

export default async function CollectionPage({ params }: Props) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const dict = getDictionary(locale);
  const source = await getCollectionBySlug(slug);
  if (!source) notFound();

  const overlay = getOverlays().collections.get(source.id);
  const collection = localizeCollection(source, overlay, locale);
  if (!collection) {
    const original = sourceLocaleOf('collection', overlay);
    return (
      <TranslationUnavailable
        message={dict.unavailable.page}
        linkText={dict.unavailable.original}
        href={`/${original}/projects/${source.slug}`}
        original={original}
      >
        <TranslationNotice notice={translationNotice('collection', source, overlay)} />
      </TranslationUnavailable>
    );
  }

  const photos = await getPhotosByCollection(source.id);
  const photoData = photos.map((p) => ({
    id: p.id,
    url: getPhotoUrl(p),
  }));

  return (
    <div className="container py-16 animate-fade-in">
      {/* Back link */}
      <Link
        href={`/${locale}/projects`}
        className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink dark:hover:text-ink-dark transition-colors mb-10"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19l-7-7 7-7"
          />
        </svg>
        {dict.gallery.back}
      </Link>

      {/* Header */}
      <div className="max-w-3xl mb-12">
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium tracking-wide text-ink-muted mb-4">
          <span>{collection.location}</span>
          <time className="whitespace-nowrap" dateTime={source.date}>{formatDateRange(source.date, source.end_date, locale)}</time>
          <span className="whitespace-nowrap">{dict.gallery.photos(photoData.length)}</span>
        </p>
        <div className="flex items-center">
          <h1 className="text-4xl sm:text-5xl font-display font-medium text-ink dark:text-ink-dark">
            {collection.title}
          </h1>
          <AuthGate>
            <EditCollectionButton collection={source} />
          </AuthGate>
        </div>
        <TranslationNotice notice={translationNotice('collection', source, overlay)} />
        {collection.description && (
          <p className="text-ink-secondary dark:text-ink-dark-secondary leading-relaxed mt-4">
            {collection.description}
          </p>
        )}
      </div>

      <div className="h-px bg-border dark:bg-border-dark mb-10" />

      {/* Photo grid — masonry */}
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
        {photoData.map((photo, index) => (
          <div
            key={photo.id}
            className="break-inside-avoid overflow-hidden rounded-xl"
          >
            <DeletablePhoto
              id={photo.id}
              url={photo.url}
              alt={photoAlt(photo.id, locale, dict.gallery.photoAlt(collection.title, index + 1, photoData.length))}
              collectionSlug={source.slug}
            />
          </div>
        ))}
      </div>

      {/* Photo uploader for authenticated users */}
      <AuthGate>
        <div className="mt-12 pt-10 border-t border-border dark:border-border-dark">
          <h3 lang="en" className="text-sm font-medium uppercase tracking-[0.12em] text-ink-muted mb-4">Upload Photos</h3>
          <PhotoUploader collectionId={source.id} storagePath={`collections/${source.slug}`} />
        </div>
      </AuthGate>
    </div>
  );
}

export async function generateStaticParams() {
  const slugs = await getAllCollectionSlugs();
  return slugs.map((slug) => ({ slug }));
}
