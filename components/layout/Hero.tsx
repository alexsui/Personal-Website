import Button from '@/components/ui/Button';
import Image from 'next/image';
import { DbProfile } from '@/lib/db/types';
import AuthGate from '@/components/admin/AuthGate';
import EditProfileButton from '@/components/admin/EditProfileButton';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { localizeHref } from '@/lib/i18n/paths';
import type { LocalizedProfile } from '@/lib/i18n/translations';

type Props = {
  /** Untouched source record, for the editor and shared fields such as name and photo. */
  profile: DbProfile;
  /** Introduction in the page language, or null while its translation is out of date. */
  view: LocalizedProfile | null;
  locale: Locale;
  dict: Dictionary;
  adminNotice?: React.ReactNode;
};

export default function Hero({ profile, view, locale, dict, adminNotice }: Props) {
  return (
    <section className="py-20 sm:py-28">
      <div className="container">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_14rem] items-center gap-12">
          {/* Text Content */}
          <div className="animate-fade-in-up">
            <div className="flex flex-wrap items-baseline gap-3 mb-6">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-display font-medium leading-[1.05] text-ink dark:text-ink-dark">
                {dict.home.greeting}{' '}
                <span lang="en" className="italic">{profile.name.split(' ')[0]}</span>
              </h1>
              <AuthGate>
                <EditProfileButton profile={profile} />
              </AuthGate>
            </div>
            {adminNotice}

            <p className="text-base sm:text-lg font-medium text-ink dark:text-ink-dark mb-5">
              {dict.jobTitle} · {dict.focus}
            </p>

            {/* Bio */}
            <div className="space-y-4 text-base sm:text-lg text-ink-secondary dark:text-ink-dark-secondary leading-relaxed max-w-lg lg:max-w-2xl mb-10">
              {view ? (
                view.bio.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))
              ) : (
                <p>{dict.home.profileUnavailable}</p>
              )}
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              <Button href={localizeHref(profile.cta?.href ?? '/about', locale)}>
                {view?.ctaLabel ?? dict.home.aboutMe}
              </Button>
              <Button href={`/${locale}/contact`} variant="secondary">
                {dict.home.getInTouch}
              </Button>
            </div>
          </div>

          {/* Profile Image */}
          <div
            className="justify-self-center lg:justify-self-end animate-fade-in-up"
            style={{ animationDelay: '120ms' }}
          >
            <div className="relative w-56 h-56 sm:w-64 sm:h-64 lg:w-56 lg:h-56">
              {/* Subtle decorative ring */}
              <div className="absolute inset-0 rounded-full border border-border dark:border-border-dark" />
              <div className="absolute inset-2 rounded-full overflow-hidden">
                <Image
                  src={profile.photo_url ?? '/images/profile.jpg'}
                  alt={profile.name}
                  width={256}
                  height={256}
                  className="w-full h-full object-cover rounded-full"
                  priority
                />
              </div>
            </div>
          </div>
        </div>

        {/* Highlights */}
        {view && view.highlights.length > 0 && (
          <div
            className="mt-20 animate-fade-in-up"
            style={{ animationDelay: '240ms' }}
          >
            <p className="section-label mb-5">{dict.home.highlights}</p>
            <ul className="space-y-2.5 text-ink-secondary dark:text-ink-dark-secondary">
              {view.highlights.map((h, i) => (
                <li key={i} className="flex items-baseline gap-3">
                  <span className="w-1 h-1 rounded-full bg-ink-muted shrink-0 translate-y-[-1px]" />
                  {h.url && h.label && h.text.includes(h.label) ? (
                    <span>
                      {h.text.split(h.label)[0]}
                      <a
                        href={h.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-4 decoration-border dark:decoration-border-dark hover:decoration-ink dark:hover:decoration-ink-dark transition-colors"
                      >
                        {h.label}
                      </a>
                      {h.text.split(h.label)[1] ?? ''}
                    </span>
                  ) : h.url ? (
                    <a
                      href={h.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4 decoration-border dark:decoration-border-dark hover:decoration-ink dark:hover:decoration-ink-dark transition-colors"
                    >
                      {h.text}
                    </a>
                  ) : (
                    h.text
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
