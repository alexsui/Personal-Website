'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { stripLocale } from '@/lib/i18n/paths';

// Shown when a known route has no record (missing article or album). It receives no params,
// so it reads the locale from the URL; the layout has already validated it.
const copy = {
  zh: { heading: '找不到頁面', body: '你要找的頁面不存在，或已經移到其他位置。', home: '回到首頁' },
  en: { heading: 'Page not found', body: 'The page you’re looking for doesn’t exist or has moved.', home: 'Go to the home page' },
};

export default function NotFound() {
  const locale = stripLocale(usePathname() ?? '/').locale ?? 'en';
  const text = copy[locale];
  return (
    <div className="container py-16 text-center">
      <title>{`${text.heading} · Samuel Toh`}</title>
      <h1 className="text-2xl font-display font-medium text-ink dark:text-ink-dark mb-4">{text.heading}</h1>
      <p className="text-ink-secondary dark:text-ink-dark-secondary mb-6">{text.body}</p>
      <Link href={`/${locale}`} className="text-ink-muted underline underline-offset-4 hover:text-ink dark:hover:text-ink-dark transition-colors">
        {text.home}
      </Link>
    </div>
  );
}
