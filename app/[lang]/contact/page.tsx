import { getProfile } from '@/lib/db/profile';
import { profile as fallbackProfile } from '@/lib/profile';
import { createPageMetadata } from '@/lib/seo';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { LISTING_LOCALES } from '@/lib/i18n/availability';
import { resolveLocale, type LangParams } from '@/lib/i18n/route';
import type { Metadata } from 'next';
import ContactActions from './ContactActions';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: LangParams }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  return createPageMetadata({
    locale,
    title: dict.meta.contactTitle,
    description: dict.meta.contactDescription,
    path: '/contact',
    available: LISTING_LOCALES,
    siteName: dict.siteName,
  });
}

export default async function ContactPage({ params }: { params: LangParams }) {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  const profile = await getProfile();
  const email = profile?.email || fallbackProfile.recipientEmail;
  const linkedin = profile?.social?.linkedin || fallbackProfile.social.linkedin;

  return (
    <div className="container py-16 animate-fade-in">
      <div className="max-w-2xl">
        <h1 className="text-4xl sm:text-5xl font-display font-medium mb-4 text-ink dark:text-ink-dark">
          {dict.contact.heading}
        </h1>
        <p className="text-ink-secondary dark:text-ink-dark-secondary leading-relaxed max-w-xl mb-10">
          {dict.contact.intro}
        </p>

        <ContactActions
          email={email}
          labels={{ copy: dict.contact.copy, copied: dict.contact.copied, copyFailed: dict.contact.copyFailed }}
        />

        <div className="mt-6 pt-6 border-t border-border dark:border-border-dark">
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-secondary dark:text-ink-dark-secondary underline underline-offset-4 decoration-border dark:decoration-border-dark hover:text-ink dark:hover:text-ink-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {dict.contact.linkedin} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </div>
  );
}
