import { intlLocale, type Locale } from './config.ts';

// Dates in the database are calendar dates; format them in UTC so they never shift a day.
// zh-TW renders a short month as digits (2026/2/19); a long month gives 2026年2月19日.
function formatter(locale: Locale, options: Intl.DateTimeFormatOptions) {
  const month = locale === 'zh' && options.month === 'short' ? 'long' : options.month;
  return new Intl.DateTimeFormat(intlLocale[locale], { timeZone: 'UTC', ...options, month });
}

const style = {
  full: { year: 'numeric', month: 'long', day: 'numeric' },
  short: { year: 'numeric', month: 'short', day: 'numeric' },
  month: { year: 'numeric', month: 'short' },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export function formatDate(date: string, locale: Locale, variant: keyof typeof style = 'short'): string {
  return formatter(locale, style[variant]).format(new Date(date));
}

export function formatDateRange(start: string, end: string | null | undefined, locale: Locale): string {
  if (!end) return formatDate(start, locale);
  if (locale === 'en') return formatter(locale, style.short).formatRange(new Date(start), new Date(end));
  // ICU's zh-TW range pattern is numeric, so compose 2026年2月19日至21日 directly.
  const [a, b] = [new Date(start), new Date(end)];
  const tail = a.getUTCFullYear() !== b.getUTCFullYear()
    ? formatDate(end, locale)
    : a.getUTCMonth() !== b.getUTCMonth()
      ? `${b.getUTCMonth() + 1}月${b.getUTCDate()}日`
      : `${b.getUTCDate()}日`;
  return `${formatDate(start, locale)}至${tail}`;
}
