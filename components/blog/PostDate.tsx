import type { Locale } from '@/lib/i18n/config';
import { formatDate } from '@/lib/i18n/format';

export default function PostDate({ date, locale, className }: { date: string; locale: Locale; className?: string }) {
  return <time dateTime={date} className={className}>{formatDate(date, locale)}</time>;
}
