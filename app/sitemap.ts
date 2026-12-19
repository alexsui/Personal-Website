import type { MetadataRoute } from 'next';
import { getPosts } from '@/lib/db/posts';
import { getCollections } from '@/lib/db/collections';
import { getProfile } from '@/lib/db/profile';
import { getAboutSections } from '@/lib/db/about';
import { getOverlays } from '@/lib/i18n/overlay-store';
import { buildSitemap } from '@/lib/i18n/availability';

// The published source can change after the translation files are deployed.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, collections, profile, about] = await Promise.all([
    getPosts(),
    getCollections(),
    getProfile(),
    getAboutSections(),
  ]);
  return buildSitemap({ posts, collections, profile, about, overlays: getOverlays() });
}
