import Link from 'next/link';
import { htmlLang, type Locale } from '@/lib/i18n/config';

/** Shown instead of silently falling back to another language. */
export default function TranslationUnavailable({
  message,
  linkText,
  href,
  original,
  children,
}: {
  message: string;
  linkText: string;
  href: string;
  /** Language of the version the link leads to. */
  original: Locale;
  children?: React.ReactNode;
}) {
  return (
    <div className="container py-16 animate-fade-in">
      <div className="max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-display font-medium text-ink dark:text-ink-dark mb-6">{message}</h1>
        {children}
        <Link
          href={href}
          hrefLang={htmlLang[original]}
          className="inline-flex min-h-11 items-center gap-2 text-accent dark:text-accent-dark underline underline-offset-4 decoration-accent/30"
        >
          {linkText} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
