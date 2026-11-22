import { revalidatePath } from 'next/cache';
import { locales } from './config';

/** Revalidates an unprefixed page path in every language, e.g. /blog -> /zh/blog and /en/blog. */
export function revalidateLocalized(path: string) {
  for (const locale of locales) revalidatePath(`/${locale}${path === '/' ? '' : path}`);
}
