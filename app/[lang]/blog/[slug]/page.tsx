import ArticleTitle from '@/components/blog/ArticleTitle';
import { getPosts, getPostBySlug, getAllPostSlugs } from '@/lib/db/posts';
import { getPostCategory } from '@/lib/blog-categories';
import { getSession } from '@/lib/auth';
import { articleEmphasis } from '@/lib/article-emphasis';
import { articleLabels, featureFor } from '@/lib/portfolio';
import { renderArticle } from '@/lib/markdown';
import PostBody from '@/components/blog/PostBody';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import EditPostButton from '@/components/admin/EditPostButton';
import TranslationNotice from '@/components/admin/TranslationNotice';
import TranslationUnavailable from '@/components/i18n/TranslationUnavailable';
import { createPageMetadata, createPersonStructuredData, localeUrl, socialImage, SITE_URL, unavailableMetadata } from '@/lib/seo';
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
    image: post.cover_url || undefined,
    card: featureFor(view)?.card,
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
        {session && <TranslationNotice notice={translationNotice('post', post, overlay)} />}
      </TranslationUnavailable>
    );
  }

  const [{ html, headings, minutes }, profile, published] = await Promise.all([
    renderArticle(view.content, locale, articleLabels(view), articleEmphasis(view)),
    getProfile().catch(() => null),
    getPosts().catch(() => []),
  ]);
  const category = getPostCategory(post.tags ?? []);
  const otherPosts = published.flatMap((p) => p.id === post.id ? [] :
    localizePost(p, overlays.posts.get(p.id), locale) ?? []);
  const nextPost = otherPosts.find((p) =>
    category && category.id === getPostCategory(p.source.tags ?? [])?.id
  ) ?? otherPosts[0];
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
    image: post.cover_url ? new URL(post.cover_url, SITE_URL).toString() : socialImage(locale, featureFor(view)?.card),
  };
  const authorName = locale === 'zh' ? profile?.chinese_name ?? '杜得人' : profile?.name ?? 'Samuel Toh';

  return (
    <div className="container py-8 md:py-14 animate-fade-in">
      {!post.draft && <StructuredData data={jsonLd} />}
      <article className="max-w-3xl mx-auto">
        {/* Back link */}
        <Link
          href={`/${locale}/blog`}
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink dark:hover:text-ink-dark transition-colors mb-6"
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
        <header className="mb-7">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-4">
            <time dateTime={post.date} className="section-label">
              {formatDate(post.date, locale, 'full')}
            </time>
            <span className="text-sm text-ink-muted">{dict.blog.readingTime(minutes)}</span>
            <span className="text-sm text-ink-muted">
              {dict.blog.by}{locale === 'zh' ? '：' : ' '}
              <Link href={`/${locale}/about`} rel="author" className="underline underline-offset-4">{authorName}</Link>
            </span>
          </p>
          <div className="flex items-start gap-3">
            <h1 className="article-title text-3xl sm:text-4xl lg:text-5xl font-display font-medium text-ink dark:text-ink-dark mb-5 leading-snug sm:leading-tight text-balance">
              <ArticleTitle title={view.title} />
            </h1>
            {post.draft && (
              <span lang="en" className="mt-2 text-xs font-medium uppercase tracking-wider bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">
                Draft
              </span>
            )}
            {session && <EditPostButton post={post} sourceLocale={sourceLocale} />}
          </div>
          {session && <TranslationNotice notice={translationNotice('post', post, overlay)} />}
          <p className="text-lg leading-relaxed text-ink-secondary dark:text-ink-dark-secondary mb-3">{view.summary}</p>
          {category && (
            <Link
              href={`/${locale}/blog?category=${category.id}`}
              className="inline-flex py-1 text-sm text-ink-muted underline underline-offset-4 decoration-border dark:decoration-border-dark hover:text-ink dark:hover:text-ink-dark transition-colors"
            >
              {category.label[locale]}
            </Link>
          )}
          {headings.length > 1 && (
            <nav aria-label={dict.blog.contents} className="mt-4">
              <details>
                <summary className="cursor-pointer font-semibold text-sm py-2 w-fit">{dict.blog.contents}</summary>
                <ol className="mt-1 list-decimal pl-6 text-sm">
                  {headings.map(({ id, title }) => (
                    <li key={id}>
                      <a className="inline-block py-2 hover:underline underline-offset-4" href={`#${id}`}>{title}</a>
                    </li>
                  ))}
                </ol>
              </details>
            </nav>
          )}
        </header>

        {/* Divider */}
        <div className="h-px bg-border dark:bg-border-dark mb-10" />

        {/* Article content */}
        <PostBody html={html} locale={locale} />
        <footer className="mt-14 border-t border-border dark:border-border-dark pt-8">
          {nextPost && (
            <>
              <h2 className="section-label mb-2">{dict.blog.more}</h2>
              <Link className="font-display text-2xl hover:underline underline-offset-4" href={`/${locale}/blog/${nextPost.source.slug}`}>{nextPost.title} →</Link>
            </>
          )}
          <div className="flex flex-wrap gap-x-6 mt-6 text-sm underline underline-offset-4">
            <Link className="py-2" href={`/${locale}/about#experience`}>{dict.home.aboutMe}</Link>
            <Link className="py-2" href={`/${locale}/contact`}>{dict.blog.contact}</Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
