import type { Locale } from '../config.ts';
import en, { type Dictionary } from './en.ts';
import zh from './zh.ts';

const dictionaries: Record<Locale, Dictionary> = { en, zh };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export type { Dictionary };
