import { getPostBySlug, getAllPostSlugs } from '@/lib/db/posts';
import { getPostCategory } from '@/lib/blog-categories';
import { getSession } from '@/lib/auth';
import { mdToHtml } from '@/lib/markdown';
import PostBody from '@/components/blog/PostBody';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import EditPostButton from '@/components/admin/EditPostButton';
import TranslationNotice from '@/components/admin/TranslationNotice';
import TranslationUnavailable from '@/components/i18n/TranslationUnavailable';
import { createPageMetadata, createPersonStructuredData, localeUrl, SITE_URL, unavailableMetadata } from '@/lib/seo';
import { getProfile } from '@/lib/db/profile';
import StructuredData from '@/components/StructuredData';
import { htmlLang } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { formatDate } from '@/lib/i18n/format';
import { getOverlays } from '@/lib/i18n/overlay-store';
import { postLocales } from '@/lib/i18n/availability';
import { localizePost, sourceLocaleOf, translationNotice } from '@/lib/i18n/translations';
import { resolveLocale } from '@/lib/i18n/route';
import type { Metadata } from 'next';

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getAllPostSlugs();
  return slugs.map((slug) => ({ slug }));
}

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const dict = getDictionary(locale);
  const post = await getPostBySlug(slug);
  if (!post) return { title: dict.meta.notFoundTitle, robots: { index: false, follow: false } };

  const overlay = getOverlays().posts.get(post.id);
  const view = localizePost(post, overlay, locale);
  if (!view) return unavailableMetadata(dict.meta.unavailableTitle);

  return createPageMetadata({
    locale,
    title: view.title,
    description: view.summary,
    path: `/blog/${post.slug}`,
    available: postLocales(post, getOverlays()),
    siteName: dict.siteName,
    image: post.cover_url ?? undefined,
    article: { publishedTime: post.date, modifiedTime: post.updated_at },
  });
}

export default async function PostPage({ params }: Props) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const dict = getDictionary(locale);
  const session = await getSession();
  const includeDrafts = !!session;

  const post = await getPostBySlug(slug, includeDrafts);
  if (!post) notFound();

  const overlays = getOverlays();
  const overlay = overlays.posts.get(post.id);
  const sourceLocale = sourceLocaleOf('post', overlay);
  const view = localizePost(post, overlay, locale);

  if (!view) {
    return (
      <TranslationUnavailable
        message={dict.unavailable.post}
        linkText={dict.unavailable.original}
        href={`/${sourceLocale}/blog/${post.slug}`}
        original={sourceLocale}
      >
        <TranslationNotice notice={translationNotice('post', post, overlay)} />
      </TranslationUnavailable>
    );
  }

  const [html, profile] = await Promise.all([
    mdToHtml(view.content, locale),
    getProfile().catch(() => null),
  ]);
  const category = getPostCategory(post.tags ?? []);
  const url = localeUrl(locale, `/blog/${post.slug}`);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    url,
    mainEntityOfPage: url,
    headline: view.title,
    description: view.summary,
    datePublished: post.date,
    dateModified: post.updated_at,
    inLanguage: htmlLang[locale],
    ...(locale !== sourceLocale
      ? { translationOfWork: { '@id': `${localeUrl(sourceLocale, `/blog/${post.slug}`)}#article` } }
      : {}),
    author: createPersonStructuredData(profile),
    ...(post.cover_url ? { image: new URL(post.cover_url, SITE_URL).toString() } : {}),
  };
  const authorName = locale === 'zh' ? profile?.chinese_name ?? '杜得人' : profile?.name ?? 'Samuel Toh';

  return (
    <div className="container py-16 animate-fade-in">
      {!post.draft && <StructuredData data={jsonLd} />}
      <article className="max-w-3xl mx-auto">
        {/* Back link */}
        <Link
          href={`/${locale}/blog`}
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
          {dict.blog.back}
        </Link>

        {/* Article header */}
        <header className="mb-12">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-4">
            <time dateTime={post.date} className="section-label">
              {formatDate(post.date, locale, 'full')}
            </time>
            <span className="text-sm text-ink-muted">
              {dict.blog.by}{locale === 'zh' ? '：' : ' '}
              <Link href={`/${locale}/about`} rel="author" className="underline underline-offset-4">{authorName}</Link>
            </span>
          </p>
          <div className="flex items-start gap-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-medium text-ink dark:text-ink-dark mb-5 leading-[1.1]">
              {view.title}
            </h1>
            {post.draft && (
              <span lang="en" className="mt-2 text-xs font-medium uppercase tracking-wider bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
                Draft
              </span>
            )}
            <EditPostButton post={post} sourceLocale={sourceLocale} />
          </div>
          <TranslationNotice notice={translationNotice('post', post, overlay)} />
          {category && (
            <Link
              href={`/${locale}/blog?category=${category.id}`}
              className="inline-flex py-1 text-sm text-ink-muted underline underline-offset-4 decoration-border dark:decoration-border-dark hover:text-ink dark:hover:text-ink-dark transition-colors"
            >
              {category.label[locale]}
            </Link>
          )}
        </header>

        {/* Divider */}
        <div className="h-px bg-border dark:bg-border-dark mb-10" />

        {/* Article content */}
        <PostBody html={html} locale={locale} />
      </article>
    </div>
  );
}
