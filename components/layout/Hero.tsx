import Image from 'next/image';
import Button from '@/components/ui/Button';
import AuthGate from '@/components/admin/AuthGate';
import EditProfileButton from '@/components/admin/EditProfileButton';
import type { DbProfile } from '@/lib/db/types';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/config';
import { localizeHref } from '@/lib/i18n/paths';
import { sourceHashFor, type LocalizedProfile } from '@/lib/i18n/translations';
import { profileRevision } from '@/lib/portfolio';

type Props = {
  profile: DbProfile;
  view: LocalizedProfile | null;
  locale: Locale;
  dict: Dictionary;
  adminNotice?: React.ReactNode;
};

export default function Hero({ profile, view, locale, dict, adminNotice }: Props) {
  const editedIntro = sourceHashFor('profile', profile) === profileRevision;
  const intro = view ? (editedIntro ? dict.home.intro : view.bio) : dict.home.profileUnavailable;
  const experience = !profile.cta?.href || profile.cta.href === '/about';
  const target = experience ? '/about#experience' : profile.cta.href!;
  return (
    <section className="container pt-8 pb-7 md:pt-16 md:pb-14">
      <div className="home-intro">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display font-medium tracking-tight text-balance">
              {locale === 'zh' ? profile.chinese_name || dict.home.greeting : (
                <>{dict.home.greeting} <i>{profile.name.split(' ')[0]}</i></>
              )}
            </h1>
            <AuthGate><EditProfileButton profile={profile} /></AuthGate>
          </div>
          <p className="text-sm min-[380px]:text-base md:text-lg font-semibold mt-2">{dict.jobTitle}</p>
        </div>
        <Image src={profile.photo_url || '/images/profile.jpg'} alt={profile.name}
          width={200} height={200} sizes="(min-width: 768px) 192px, 18vw" loading="eager"
          className="home-portrait rounded-full object-cover" />
        <div className="col-span-full md:col-span-1">
          {adminNotice}
          <p className="max-w-2xl whitespace-pre-line leading-relaxed md:text-lg md:leading-relaxed text-ink-secondary dark:text-ink-dark-secondary">{intro}</p>
          <div className="mt-5 md:mt-7 flex flex-wrap gap-3">
            <Button href={localizeHref(target, locale)} className="!px-5">{experience ? dict.home.aboutMe : view?.ctaLabel ?? dict.nav.about}</Button>
            <Button href={`/${locale}/contact`} variant="secondary" className="!px-5">{dict.home.getInTouch}</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
