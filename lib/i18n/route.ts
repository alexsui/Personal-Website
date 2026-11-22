import { notFound } from 'next/navigation';
import { isLocale, locales, type Locale } from './config';

export type LangParams = Promise<{ lang: string }>;

/** The route's locale; any other first segment is a 404. */
export async function resolveLocale(params: LangParams): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

export function localeStaticParams() {
  return locales.map((lang) => ({ lang }));
}
