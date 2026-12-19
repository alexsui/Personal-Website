import { photoAlt } from '@/lib/i18n/photo-alt';
import { getCollections } from '@/lib/db/collections';
import { getPhotosByCollection, getMomentPhotos, getPhotoUrl } from '@/lib/db/photos';
import GalleryTabs from '@/components/ui/GalleryTabs';
import AuthGate from '@/components/admin/AuthGate';
import NewCollectionButton from '@/components/admin/NewCollectionButton';
import { createPageMetadata } from '@/lib/seo';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { formatDateRange } from '@/lib/i18n/format';
import { getOverlays } from '@/lib/i18n/overlay-store';
import { LISTING_LOCALES } from '@/lib/i18n/availability';
import { localizeCollection, translationNotice, type LocalizedCollection } from '@/lib/i18n/translations';
import { resolveLocale, type LangParams } from '@/lib/i18n/route';
import type { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: LangParams }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  return createPageMetadata({
    locale,
    title: dict.meta.galleryTitle,
    description: dict.meta.galleryDescription,
    path: '/projects',
    available: LISTING_LOCALES,
    siteName: dict.siteName,
  });
}

export default async function GalleryPage({ params }: { params: LangParams }) {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  const overlays = getOverlays();
  const dbCollections = await getCollections();
  const dbMoments = await getMomentPhotos();

  // Albums without a current translation are left out rather than shown in another language.
  const localized = dbCollections
    .map((c) => localizeCollection(c, overlays.collections.get(c.id), locale))
    .filter((c): c is LocalizedCollection => c !== null);

  const collections = await Promise.all(
    localized.map(async (c) => {
      const photos = await getPhotosByCollection(c.source.id);
      const coverPhoto = photos.find((photo) => photo.id === c.source.cover_photo_id) ?? photos[0];
      return {
        slug: c.source.slug,
        title: c.title,
        dateTime: c.source.date,
        dateFormatted: formatDateRange(c.source.date, c.source.end_date, locale),
        location: c.location,
        description: c.description,
        coverUrl: coverPhoto ? getPhotoUrl(coverPhoto) : '',
        photoCountLabel: dict.gallery.photos(photos.length),
        adminNotice: translationNotice('collection', c.source, overlays.collections.get(c.source.id)),
      };
    })
  );

  const moments = dbMoments.map((p, index) => ({
    alt: photoAlt(p.id, locale, `${dict.gallery.momentAlt} ${index + 1}`),
    id: p.id,
    url: getPhotoUrl(p),
  }));

  return (
    <div className="container py-16 animate-fade-in">
      {/* Page Header */}
      <div className="max-w-3xl mb-12">
        <div className="flex flex-wrap items-baseline gap-4">
          <h1 className="text-4xl sm:text-5xl font-display font-medium text-ink dark:text-ink-dark">
            {dict.gallery.heading}
          </h1>
          <AuthGate>
            <NewCollectionButton />
          </AuthGate>
        </div>
      </div>

      <GalleryTabs
        locale={locale}
        collections={collections}
        moments={moments}
        labels={{
          albums: dict.gallery.albums,
          moments: dict.gallery.moments,
          noAlbums: dict.gallery.noAlbums,
          noMoments: dict.gallery.noMoments,
        }}
      />
    </div>
  );
}
