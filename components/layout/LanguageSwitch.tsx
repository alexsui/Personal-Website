'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { LOCALE_COOKIE, otherLocale, type Locale } from '@/lib/i18n/config';
import { localizeHref, switchLocaleHref } from '@/lib/i18n/paths';

const options = [
  { locale: 'zh', text: '中文', lang: 'zh-Hant', name: '繁體中文' },
  { locale: 'en', text: 'EN', lang: 'en', name: 'English' },
] as const;

export default function LanguageSwitch({ locale, label }: { locale: Locale; label: string }) {
  const pathname = usePathname() || `/${locale}`;
  const target = otherLocale(locale);
  // The server renders the plain path. After hydration the link also carries the current
  // filters and fragment, so a normal click, a modified click or "open in new tab" all
  // land on the same view in the other language.
  const [href, setHref] = useState(() => localizeHref(pathname, target));

  const refresh = useCallback(() => {
    setHref(switchLocaleHref(window.location.pathname, window.location.search, window.location.hash, target));
  }, [target]);

  useEffect(() => {
    refresh();
    // Fragment changes and back/forward do not change the pathname.
    window.addEventListener('hashchange', refresh);
    window.addEventListener('popstate', refresh);
    return () => {
      window.removeEventListener('hashchange', refresh);
      window.removeEventListener('popstate', refresh);
    };
  }, [pathname, refresh]);

  function remember() {
    document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <div role="group" aria-label={label} className="flex items-center text-sm font-medium">
      {options.map((option, index) => (
        <span key={option.locale} className="flex items-center">
          {index > 0 && <span aria-hidden="true" className="px-1 text-ink-muted/60">/</span>}
          {option.locale === locale ? (
            <span aria-current="true" lang={option.lang} title={option.name} className="px-1.5 py-1 text-ink dark:text-ink-dark">
              {option.text}
            </span>
          ) : (
            // A plain link: a full navigation refreshes <html lang> for the new language.
            <a
              href={href}
              hrefLang={option.lang}
              lang={option.lang}
              aria-label={option.name}
              // Client-side filter changes don't fire an event, so re-read the URL just before use.
              onPointerEnter={refresh}
              onFocus={refresh}
              onPointerDown={refresh}
              onContextMenu={refresh}
              onClick={remember}
              onAuxClick={remember}
              className="px-1.5 py-1 rounded text-ink-muted hover:text-ink dark:hover:text-ink-dark transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              {option.text}
            </a>
          )}
        </span>
      ))}
    </div>
  );
}
