import { getPosts } from '@/lib/db/posts';
import { selectWriting } from '@/lib/portfolio';
import { getAboutSections } from '@/lib/db/about';
import { getProfile } from '@/lib/db/profile';
import AuthGate from '@/components/admin/AuthGate';
import EditAboutButton from '@/components/admin/EditAboutButton';
import AddAboutButton from '@/components/admin/AddAboutButton';
import SectionGate from '@/components/admin/SectionGate';
import TranslationNotice from '@/components/admin/TranslationNotice';
import TranslationUnavailable from '@/components/i18n/TranslationUnavailable';
import Image from 'next/image';
import { createPageMetadata, createPersonStructuredData, localeUrl, unavailableMetadata } from '@/lib/seo';
import StructuredData from '@/components/StructuredData';
import { htmlLang, otherLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { getOverlays } from '@/lib/i18n/overlay-store';
import { aboutLocales } from '@/lib/i18n/availability';
import { localizeAbout, localizePost, translationNotice, type LocalizedAboutSection } from '@/lib/i18n/translations';
import { resolveLocale, type LangParams } from '@/lib/i18n/route';
import type { Metadata } from 'next';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: LangParams }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  const available = aboutLocales(await getAboutSections(), getOverlays());
  if (!available.includes(locale)) return unavailableMetadata(dict.meta.unavailableTitle);
  return createPageMetadata({
    locale,
    title: dict.meta.aboutTitle,
    description: dict.meta.aboutDescription,
    path: '/about',
    available,
    siteName: dict.siteName,
  });
}

function groupByType(sections: LocalizedAboutSection[]): Record<string, LocalizedAboutSection[]> {
  return sections.reduce((acc, s) => {
    const type = s.source.type;
    if (!acc[type]) acc[type] = [];
    acc[type].push(s);
    return acc;
  }, {} as Record<string, LocalizedAboutSection[]>);
}

function ResumeText({ text }: { text: string }) {
  return text.split(/\*\*([^*\n]+)\*\*/g).map((part, index) =>
    index % 2 === 0 ? part : (
      <strong key={index} className="font-semibold text-ink dark:text-ink-dark">{part}</strong>
    )
  );
}

export default async function AboutPage({ params }: { params: LangParams }) {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  const overlays = getOverlays();
  const [sources, profile, posts] = await Promise.all([getAboutSections(), getProfile(), getPosts().catch(() => [])]);
  const writing = selectWriting(posts.flatMap((post) =>
    localizePost(post, overlays.posts.get(post.id), locale) ?? []
  ), locale);
  const sections = localizeAbout(sources, overlays.about, locale);

  if (!sections) {
    const original = otherLocale(locale);
    return (
      <TranslationUnavailable
        message={dict.unavailable.page}
        linkText={dict.unavailable.original}
        href={`/${original}/about`}
        original={original}
      />
    );
  }

  const grouped = groupByType(sections);
  const notices = sources
    .map((section) => translationNotice('about', section, overlays.about.get(section.id)))
    .filter(Boolean);

  const experiences = grouped['experience'] ?? [];
  const educations = grouped['education'] ?? [];
  const publications = grouped['publication'] ?? [];
  const achievements = grouped['achievement'] ?? [];
  const skillGroups = grouped['skill_group'] ?? [];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${localeUrl(locale, '/about')}#profile`,
    url: localeUrl(locale, '/about'),
    inLanguage: htmlLang[locale],
    mainEntity: createPersonStructuredData(profile),
  };

  return (
    <div className="container resume py-10 md:py-16">
      <StructuredData data={jsonLd} />
      <div className="max-w-3xl">
        {/* Page Header */}
        <h1 className="text-4xl sm:text-5xl font-display font-medium mb-4 text-ink dark:text-ink-dark">
          {dict.about.heading}
        </h1>
        <TranslationNotice notice={notices.length ? `${notices.length} section(s): ${notices[0]}` : null} />
        <div className="mb-8">
          {profile?.chinese_name && (
            <p className="text-lg text-ink-secondary dark:text-ink-dark-secondary">
              <span lang="zh-Hant">{profile.chinese_name}</span>
              {' · '}
              <span lang="en">{profile.name}</span>
            </p>
          )}
        </div>

        <p className="text-base leading-relaxed text-ink-secondary dark:text-ink-dark-secondary mb-5 max-w-2xl">{dict.about.intro}</p>
        <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm mb-8 print:hidden">
          <a href={`/${locale}/contact`} className="editorial-link">{dict.home.getInTouch}</a>
          <a href={`/${locale}/blog`} className="text-accent dark:text-accent-dark underline underline-offset-4 decoration-accent/30">{dict.about.readWriting}</a>
          <a href={`/${locale}/projects`} className="text-accent dark:text-accent-dark underline underline-offset-4 decoration-accent/30">{dict.about.viewPhotography}</a>
        </div>

        <div className="h-px bg-border dark:bg-border-dark mb-8" />

        {/* Experience Section */}
        <SectionGate show={experiences.length > 0}>
          <section id="experience" className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <h2 className="section-label">{dict.about.experience}</h2>
              <AuthGate>
                <AddAboutButton type="experience" nextSortOrder={experiences.length} />
              </AuthGate>
            </div>
            <div className="space-y-0 divide-y divide-border dark:divide-border-dark">
              {experiences.map((exp) => {
                const content = exp.content as { bullets?: string[]; location?: string; logo_url?: string };
                const article = writing.find((item) => item.company === exp.source.title);
                const period = [exp.date_start, exp.date_end ?? dict.about.present].filter(Boolean).join(' – ');
                return (
                  <div key={exp.source.id} className="py-8 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3 sm:gap-4 mb-4">
                      {content.logo_url && (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-white p-1.5 dark:border-border-dark">
                          <Image
                            src={content.logo_url}
                            alt=""
                            width={48}
                            height={48}
                            className="h-full w-full object-contain"
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-2xl font-medium text-ink dark:text-ink-dark">
                              {exp.source.url ? (
                                <a href={exp.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 decoration-border dark:decoration-border-dark hover:decoration-ink dark:hover:decoration-ink-dark transition-colors">
                                  {exp.title}
                                </a>
                              ) : (
                                exp.title
                              )}
                            </h3>
                            <AuthGate>
                              <EditAboutButton section={exp.source} />
                            </AuthGate>
                          </div>
                          <span className="text-xs font-medium uppercase tracking-label text-ink-muted whitespace-nowrap">
                            {period}
                          </span>
                        </div>
                        {exp.subtitle && (
                          <p className="text-sm text-ink-secondary dark:text-ink-dark-secondary mb-1">
                            {exp.subtitle}
                          </p>
                        )}
                        {content.location && (
                          <p className="text-xs text-ink-muted">{content.location}</p>
                        )}
                      </div>
                    </div>
                    {content.bullets && content.bullets.length > 0 && (
                      <ul className="space-y-2">
                        {content.bullets.map((item, i) => (
                          <li
                            key={i}
                            className="text-sm text-ink-secondary dark:text-ink-dark-secondary pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1.5 before:h-px before:bg-ink-muted"
                          >
                            <ResumeText text={item} />
                          </li>
                        ))}
                      </ul>
                    )}
                    {article && <a className="inline-block mt-4 text-sm editorial-link print:hidden" href={`/${locale}/blog/${article.slug}`}>
                      {article.title} <span aria-hidden="true">→</span>
                    </a>}
                  </div>
                );
              })}
            </div>
          </section>
        </SectionGate>

        <div className="h-px bg-border dark:bg-border-dark mb-16" />

        {/* Education Section */}
        <SectionGate show={educations.length > 0}>
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <h2 className="section-label">{dict.about.education}</h2>
              <AuthGate>
                <AddAboutButton type="education" nextSortOrder={educations.length} />
              </AuthGate>
            </div>
            <div className="space-y-0 divide-y divide-border dark:divide-border-dark">
              {educations.map((edu) => {
                const content = edu.content as { gpa?: string; bullets?: string[] };
                const period = [edu.date_start, edu.date_end].filter(Boolean).join(' – ');
                return (
                  <div key={edu.source.id} className="py-8 first:pt-0 last:pb-0">
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-2xl font-medium text-ink dark:text-ink-dark">
                          {edu.source.url ? (
                            <a href={edu.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 decoration-border dark:decoration-border-dark hover:decoration-ink dark:hover:decoration-ink-dark transition-colors">
                              {edu.title}
                            </a>
                          ) : (
                            edu.title
                          )}
                        </h3>
                        <AuthGate>
                          <EditAboutButton section={edu.source} />
                        </AuthGate>
                      </div>
                      <span className="text-xs font-medium uppercase tracking-label text-ink-muted whitespace-nowrap">
                        {period}
                      </span>
                    </div>
                    {edu.subtitle && (
                      <p className="text-sm text-ink-secondary dark:text-ink-dark-secondary">
                        {edu.subtitle}
                      </p>
                    )}
                    {content.gpa && (
                      <p className="text-sm text-ink-muted mt-1">
                        {dict.about.gpa} {content.gpa}
                      </p>
                    )}
                    {content.bullets && content.bullets.length > 0 && (
                      <ul className="mt-3 space-y-1.5">
                        {content.bullets.map((item, i) => (
                          <li
                            key={i}
                            className="text-sm text-ink-secondary dark:text-ink-dark-secondary pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1.5 before:h-px before:bg-ink-muted"
                          >
                            <ResumeText text={item} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </SectionGate>

        <div className="h-px bg-border dark:bg-border-dark mb-16" />

        {/* Publications Section */}
        <SectionGate show={publications.length > 0}>
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <h2 className="section-label">{dict.about.publications}</h2>
              <AuthGate>
                <AddAboutButton type="publication" nextSortOrder={publications.length} />
              </AuthGate>
            </div>
            <div className="space-y-0 divide-y divide-border dark:divide-border-dark">
              {publications.map((pub) => {
                const content = pub.content as { bullets?: string[] };
                return (
                  <div key={pub.source.id} className="py-8 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      {pub.source.url ? (
                        <a
                          href={pub.source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-display text-2xl font-medium text-ink dark:text-ink-dark hover:opacity-60 transition-opacity"
                        >
                          {pub.title}
                        </a>
                      ) : (
                        <span className="font-display text-2xl font-medium text-ink dark:text-ink-dark">
                          {pub.title}
                        </span>
                      )}
                      <AuthGate>
                        <EditAboutButton section={pub.source} />
                      </AuthGate>
                    </div>
                    {pub.subtitle && (
                      <p className="text-xs text-ink-muted mt-2">{pub.subtitle}</p>
                    )}
                    {content.bullets && content.bullets.length > 0 && (
                      <ul className="mt-4 space-y-1.5">
                        {content.bullets.map((item, i) => (
                          <li
                            key={i}
                            className="text-sm text-ink-secondary dark:text-ink-dark-secondary pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1.5 before:h-px before:bg-ink-muted"
                          >
                            <ResumeText text={item} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </SectionGate>

        <div className="h-px bg-border dark:bg-border-dark mb-16" />

        {/* Achievements Section */}
        <SectionGate show={achievements.length > 0}>
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-8">
              <h2 className="section-label">{dict.about.achievements}</h2>
              <AuthGate>
                <AddAboutButton type="achievement" nextSortOrder={achievements.length} />
              </AuthGate>
            </div>
            <ul className="space-y-2.5">
              {achievements.map((item) => (
                <li
                  key={item.source.id}
                  className="text-ink-secondary dark:text-ink-dark-secondary pl-4 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1.5 before:h-px before:bg-ink-muted"
                >
                  <span className="inline-flex items-center gap-2">
                    {item.source.url ? (
                      <a href={item.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 decoration-border dark:decoration-border-dark hover:decoration-ink dark:hover:decoration-ink-dark transition-colors">
                        <ResumeText text={item.title} />
                      </a>
                    ) : (
                      <span><ResumeText text={item.title} /></span>
                    )}
                    <AuthGate>
                      <EditAboutButton section={item.source} />
                    </AuthGate>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </SectionGate>

        <div className="h-px bg-border dark:bg-border-dark mb-16" />

        {/* Skills Section */}
        <SectionGate show={skillGroups.length > 0}>
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <h2 className="section-label">{dict.about.skills}</h2>
              <AuthGate>
                <AddAboutButton type="skill_group" nextSortOrder={skillGroups.length} />
              </AuthGate>
            </div>
            <div className="space-y-5">
              {skillGroups.map((group) => {
                const content = group.content as { items?: string[] };
                return (
                  <div key={group.source.id}>
                    <div className="flex items-center gap-2 mb-2.5">
                      <h3 className="text-sm font-semibold font-sans text-ink dark:text-ink-dark">
                        {group.title}
                      </h3>
                      <AuthGate>
                        <EditAboutButton section={group.source} />
                      </AuthGate>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(content.items ?? []).map((skill) => (
                        <span key={skill} className="tag">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </SectionGate>

      </div>
    </div>
  );
}
