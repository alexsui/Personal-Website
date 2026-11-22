import Image from 'next/image';
import Link from 'next/link';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { formatDate } from '@/lib/i18n/format';
import type { LocalizedPost } from '@/lib/i18n/translations';

type CollectionPreview = {
  slug: string;
  title: string;
  location: string;
  coverUrl: string;
  photoCount: number;
};

type Props = {
  posts: LocalizedPost[];
  collections: CollectionPreview[];
  featuredPhoto?: {
    src: string;
    href: string;
    alt: string;
    title: string;
    location: string;
  };
  locale: Locale;
  dict: Dictionary;
};

export default function PreviewList({ posts, collections, featuredPhoto, locale, dict }: Props) {
  const home = `/${locale}`;
  return (
    <div className="space-y-20">
      {/* Latest Posts */}
      {posts.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-8">
            <p className="section-label">{dict.home.latestPosts}</p>
            <Link
              href={`${home}/blog`}
              className="text-sm font-medium text-ink-muted hover:text-ink dark:hover:text-ink-dark transition-colors"
            >
              {dict.home.viewAll}
            </Link>
          </div>
          <div className="space-y-0 divide-y divide-border dark:divide-border-dark">
            {posts.map((p) => (
              <Link key={p.source.slug} href={`${home}/blog/${p.source.slug}`} className="group block py-6 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
                  <h3 className="font-display text-3xl font-medium text-ink dark:text-ink-dark group-hover:opacity-60 transition-opacity">
                    {p.title}
                  </h3>
                  <time dateTime={p.source.date} className="text-xs font-medium uppercase tracking-label text-ink-muted whitespace-nowrap">
                    {formatDate(p.source.date, locale, 'month')}
                  </time>
                </div>
                <p className="text-sm text-ink-secondary dark:text-ink-dark-secondary leading-relaxed line-clamp-2">
                  {p.summary}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Gallery Preview */}
      {(featuredPhoto || collections.length > 0) && (
        <>
          {posts.length > 0 && (
            <div className="h-px bg-border dark:bg-border-dark" />
          )}
          <section aria-label={dict.home.photography} id="photography" className="scroll-mt-24">
            <div className="flex items-center justify-between mb-8">
              <p className="section-label">{dict.home.photography}</p>
              <Link
                href={`${home}/projects`}
                className="text-sm font-medium text-ink-muted hover:text-ink dark:hover:text-ink-dark transition-colors"
              >
                {dict.home.viewGallery}
              </Link>
            </div>
            {featuredPhoto && (
              <figure className="grid grid-cols-1 md:grid-cols-[2fr_3fr] gap-8 md:gap-16 items-center mb-12">
                <Link href={featuredPhoto.href} className="block w-full max-w-sm mx-auto md:mx-0 rounded-xl overflow-hidden focus-ring">
                  <Image
                    src={featuredPhoto.src}
                    alt={featuredPhoto.alt}
                    width={2080}
                    height={3120}
                    sizes="(min-width: 768px) 384px, (min-width: 432px) 384px, calc(100vw - 48px)"
                    className="w-full h-auto"
                  />
                </Link>
                <figcaption className="max-w-sm">
                  <p className="section-label mb-4">{featuredPhoto.location}</p>
                  <h3 className="font-display text-3xl sm:text-4xl font-medium leading-snug text-ink dark:text-ink-dark mb-4">{featuredPhoto.title}</h3>
                  <Link href={featuredPhoto.href} className="inline-flex items-center gap-2 text-sm text-accent dark:text-accent-dark underline underline-offset-4 decoration-accent/30">
                    {dict.home.featuredLink} <span aria-hidden="true">→</span>
                  </Link>
                </figcaption>
              </figure>
            )}
            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-x-10 ${featuredPhoto ? 'border-t border-border dark:border-border-dark pt-6' : ''}`}>
              {collections.map((c) => (
                <Link
                  key={c.slug}
                  href={`${home}/projects/${c.slug}`}
                  className="group flex items-center gap-4 py-4"
                >
                  <div className="overflow-hidden rounded-lg shrink-0">
                    <Image
                      src={c.coverUrl}
                      alt={c.title}
                      width={200}
                      height={200}
                      className="w-16 h-16 object-cover group-hover:opacity-80 transition-opacity duration-300"
                    />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-medium text-ink dark:text-ink-dark group-hover:opacity-60 transition-opacity">
                      {c.title}
                    </h3>
                    <p className="text-xs font-medium uppercase tracking-label text-ink-muted mt-1">
                      {c.location} · {dict.gallery.photos(c.photoCount)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
