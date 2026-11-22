import type { MetadataRoute } from 'next';
import { getPosts } from '@/lib/db/posts';
import { getCollections } from '@/lib/db/collections';
import { getProfile } from '@/lib/db/profile';
import { getAboutSections } from '@/lib/db/about';
import { getOverlays } from '@/lib/i18n/overlay-store';
import { buildSitemap } from '@/lib/i18n/availability';

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, collections, profile, about] = await Promise.all([
    getPosts().catch(() => []),
    getCollections().catch(() => []),
    getProfile().catch(() => null),
    getAboutSections().catch(() => []),
  ]);
  return buildSitemap({ posts, collections, profile, about, overlays: getOverlays() });
}
