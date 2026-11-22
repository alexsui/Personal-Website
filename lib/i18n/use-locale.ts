'use client';

import { useParams } from 'next/navigation';
import { DEFAULT_LOCALE, isLocale, type Locale } from './config';

/** Locale of the current route, for client components such as admin editors. */
export function useLocale(): Locale {
  const params = useParams<{ lang?: string }>();
  return isLocale(params?.lang) ? params.lang : DEFAULT_LOCALE;
}
