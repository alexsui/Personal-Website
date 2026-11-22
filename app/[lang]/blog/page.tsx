import PostCard from '@/components/blog/PostCard';
import PostDate from '@/components/blog/PostDate';
import { getPosts } from '@/lib/db/posts';
import { blogCategories, getBlogCategory, getPostCategory } from '@/lib/blog-categories';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import AuthGate from '@/components/admin/AuthGate';
import NewPostButton from '@/components/admin/NewPostButton';
import EditPostButton from '@/components/admin/EditPostButton';
import TranslationNotice from '@/components/admin/TranslationNotice';
import { createPageMetadata } from '@/lib/seo';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { getOverlays } from '@/lib/i18n/overlay-store';
import { LISTING_LOCALES } from '@/lib/i18n/availability';
import { localizePost, sourceLocaleOf, translationNotice, type LocalizedPost } from '@/lib/i18n/translations';
import { resolveLocale, type LangParams } from '@/lib/i18n/route';
import type { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: LangParams }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  return createPageMetadata({
    locale,
    title: dict.meta.blogTitle,
    description: dict.meta.blogDescription,
    path: '/blog',
    available: LISTING_LOCALES,
    siteName: dict.siteName,
  });
}

export default async function BlogIndex({
  params,
  searchParams,
}: {
  params: LangParams;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  const filters = await searchParams;
  const category = getBlogCategory(filters.category);
  // Keep existing links from article tags working.
  const tag = !category && typeof filters.tag === 'string'
    ? filters.tag.toLowerCase()
    : undefined;

  const session = await getSession();
  const includeDrafts = !!session;

  const overlays = getOverlays();
  // Only articles readable in this language are listed; there is no silent fallback.
  const allPosts = (await getPosts(includeDrafts))
    .map((post) => localizePost(post, overlays.posts.get(post.id), locale))
    .filter((post): post is LocalizedPost => post !== null);
  const posts = allPosts.filter(({ source }) => category
    ? getPostCategory(source.tags ?? [])?.id === category.id
    : tag ? (source.tags ?? []).includes(tag) : true);
  const featured = allPosts.filter(({ source }) => (source.tags ?? []).includes('featured'));
  const blogPath = `/${locale}/blog`;

  return (
    <div className="container py-16 animate-fade-in">
      {/* Page Header */}
      <div className="max-w-3xl mb-12">
        <h1 className="text-4xl sm:text-5xl font-display font-medium mb-4 text-ink dark:text-ink-dark">
          {dict.blog.heading}
        </h1>
        <p className="text-ink-secondary dark:text-ink-dark-secondary leading-relaxed">
          {dict.blog.intro}
        </p>
        <AuthGate>
          <div className="mt-4">
            <NewPostButton />
          </div>
        </AuthGate>
      </div>

      <nav aria-label={dict.blog.categories} className="mb-10 flex flex-wrap gap-x-6 sm:gap-x-7 gap-y-1 items-center border-b border-border dark:border-border-dark">
        {/* Use a document navigation when clearing query filters to avoid stale router results. */}
        <a
          href={blogPath}
          aria-current={!category && !tag ? 'page' : undefined}
          className={`-mb-px py-3 text-sm whitespace-nowrap border-b transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${
            !category && !tag
              ? 'font-medium text-ink dark:text-ink-dark border-ink dark:border-ink-dark'
              : 'text-ink-muted border-transparent hover:text-ink dark:hover:text-ink-dark hover:border-ink/30 dark:hover:border-ink-dark/30'
          }`}
        >
          {dict.blog.all}
        </a>
        {blogCategories.map((item) => (
          <Link
            key={item.id}
            href={`${blogPath}?category=${item.id}`}
            aria-current={category?.id === item.id ? 'page' : undefined}
            className={`-mb-px py-3 text-sm whitespace-nowrap border-b transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${
              category?.id === item.id
                ? 'font-medium text-ink dark:text-ink-dark border-ink dark:border-ink-dark'
                : 'text-ink-muted border-transparent hover:text-ink dark:hover:text-ink-dark hover:border-ink/30 dark:hover:border-ink-dark/30'
            }`}
          >
            {item.label[locale]}
          </Link>
        ))}
      </nav>

      {!category && !tag && featured.length > 0 && (
        <section aria-label={dict.blog.featured} className="mb-12 border-l border-border dark:border-border-dark pl-5">
          <h2 className="font-sans text-xs font-medium tracking-wide text-ink-muted mb-3">{dict.blog.featured}</h2>
          <div className="space-y-4">
            {featured.map((post) => (
              <Link key={post.source.slug} href={`${blogPath}/${post.source.slug}`} className="group block">
                <h3 className="font-display text-xl sm:text-2xl text-ink dark:text-ink-dark group-hover:underline underline-offset-4 decoration-border dark:decoration-border-dark">{post.title}</h3>
                <p className="mt-1 text-xs text-ink-muted"><PostDate date={post.source.date} locale={locale} /> · {getPostCategory(post.source.tags ?? [])?.label[locale] ?? dict.blog.research}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className={category ? 'sr-only' : 'flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-6'}>
        <h2 className="font-sans text-sm font-semibold text-ink dark:text-ink-dark">{category?.label[locale] ?? (tag ? dict.blog.tag(tag) : dict.blog.allPosts)}</h2>
        {tag && <a href={blogPath} className="text-xs underline underline-offset-4 text-ink-secondary dark:text-ink-dark-secondary">{dict.blog.clearFilter}</a>}
      </div>

      {/* Posts */}
      <div className="space-y-0 divide-y divide-border dark:divide-border-dark">
        {posts.map((p) => (
          <div key={p.source.slug} className="py-8 first:pt-0 last:pb-0 flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <PostCard post={p} locale={locale} />
              {locale === p.sourceLocale && (
                <TranslationNotice notice={translationNotice('post', p.source, overlays.posts.get(p.source.id))} />
              )}
            </div>
            <EditPostButton post={p.source} sourceLocale={sourceLocaleOf('post', overlays.posts.get(p.source.id))} />
          </div>
        ))}
      </div>

      {/* Empty State */}
      {posts.length === 0 && (
        <div className="text-center py-16 rounded-2xl border border-border dark:border-border-dark">
          <p className="text-ink-secondary dark:text-ink-dark-secondary">
            {dict.blog.empty}
          </p>
        </div>
      )}
    </div>
  );
}
