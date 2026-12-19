import ArticleTitle from '@/components/blog/ArticleTitle';
import Image from 'next/image';
import Link from 'next/link';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { LocalizedProfile } from '@/lib/i18n/translations';
import type { selectWriting } from '@/lib/portfolio';

type CollectionPreview = {
  slug: string;
  title: string;
  location: string;
  coverUrl: string;
  photoCount: number;
};

type Props = {
  posts: ReturnType<typeof selectWriting>;
  highlights: LocalizedProfile['highlights'];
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

export default function PreviewList({ posts, highlights, collections, featuredPhoto, locale, dict }: Props) {
  const home = `/${locale}`;
  return (
    <div className="container pb-12">
      {posts.length > 0 && (
        <section aria-labelledby="writing">
          <div className="flex items-center justify-between border-t border-border dark:border-border-dark pt-3 md:pt-5">
            <h2 id="writing" className="section-label !text-accent dark:!text-accent-dark">{dict.home.selectedWriting}</h2>
            <Link href={`${home}/blog`} className="editorial-link text-sm py-3">{dict.home.viewAll} <span aria-hidden="true">→</span></Link>
          </div>
          <div className="grid md:grid-cols-2 md:gap-12 lg:gap-16 divide-y md:divide-y-0 divide-border dark:divide-border-dark">
            {posts.map((post) => (
              <Link key={post.slug} href={`${home}/blog/${post.slug}`}
                className="group flex flex-col py-5 first:pt-1 md:py-5 md:first:pt-5">
                <h3 className="writing-title font-display font-medium text-2xl lg:text-3xl text-balance group-hover:underline underline-offset-4 decoration-1">
                  <ArticleTitle title={post.title} />
                </h3>
                <p className="mt-2 text-sm md:text-base leading-relaxed text-ink-secondary dark:text-ink-dark-secondary">
                  {post.lead ?? post.summary}
                </p>
                <span className="mt-auto pt-3 text-sm leading-relaxed text-accent dark:text-accent-dark">
                  {dict.home.readArticle} <span aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {highlights.length > 0 && (
        <section id="highlights" aria-labelledby="highlights-label" className="border-t border-border dark:border-border-dark py-5 md:py-8">
          <h2 id="highlights-label" className="section-label !text-accent dark:!text-accent-dark">{dict.home.highlights}</h2>
          <ul className="mt-4 grid gap-y-3 md:grid-cols-2 md:gap-x-12 lg:gap-x-16 list-disc text-sm md:text-base leading-relaxed text-ink-secondary dark:text-ink-dark-secondary">
            {highlights.map(({text, url, label}) => {
              const start = label ? text.indexOf(label) : -1;
              return <li key={text} className="ml-5">{!url ? text : label && start >= 0 ? (
                <>{text.slice(0, start)}<a className="editorial-link" href={url} target="_blank" rel="noopener noreferrer">{label}</a>{text.slice(start + label.length)}</>
              ) : <a className="editorial-link" href={url} target="_blank" rel="noopener noreferrer">{text}</a>}</li>;
            })}
          </ul>
        </section>
      )}

      {(featuredPhoto || collections.length > 0) && (
        <section id="photography" aria-labelledby="photography-label" className="border-t border-border dark:border-border-dark pt-5 md:pt-8">
          <div className="grid md:grid-cols-2 gap-6 md:gap-12 lg:gap-16">
            <div className="flex items-center gap-5">
              {featuredPhoto && <Link href={featuredPhoto.href} className="shrink-0">
                <Image src={featuredPhoto.src} alt={featuredPhoto.alt} width={2080} height={3120}
                  sizes="(min-width: 768px) 140px, 76px" className="w-[76px] md:w-[140px] h-auto rounded-md" />
              </Link>}
              <div>
                <h2 id="photography-label" className="section-label">{dict.home.photography}</h2>
                {featuredPhoto && <h3 className="font-display text-xl md:text-2xl mt-2">
                  <Link href={featuredPhoto.href} className="hover:underline underline-offset-4">{featuredPhoto.title} <span aria-hidden="true">↗</span></Link>
                </h3>}
                <Link href={`${home}/projects`} className="editorial-link inline-block text-sm py-3">{dict.home.viewGallery}</Link>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-1 gap-4 self-center">
              {collections.map((c) => (
                <Link key={c.slug} href={`${home}/projects/${c.slug}`} className="group flex flex-wrap items-center gap-3">
                  <Image src={c.coverUrl} alt="" width={64} height={64} sizes="64px" className="w-16 h-16 object-cover rounded-md" />
                  <div>
                    <h3 className="font-display text-xl group-hover:underline underline-offset-4">{c.title}</h3>
                    <p className="text-xs text-ink-muted mt-1">{c.location} · {dict.gallery.photos(c.photoCount)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
