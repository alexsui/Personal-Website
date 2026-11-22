// Reads translation overlays from content/i18n. No Next.js or path-alias imports,
// so the maintenance script and node:test can load it directly.
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { isLocale, otherLocale, type Locale } from './config.ts';
import type {
  AboutOverlay,
  CollectionOverlay,
  OverlayMeta,
  PostOverlay,
  ProfileOverlay,
} from './translations.ts';

export const OVERLAY_ROOT = path.join(process.cwd(), 'content', 'i18n');

export type OverlayIndex = {
  posts: Map<string, PostOverlay>;
  profile: ProfileOverlay | null;
  about: Map<string, AboutOverlay>;
  collections: Map<string, CollectionOverlay>;
};

function fail(file: string, message: string): never {
  throw new Error(`Invalid translation overlay ${file}: ${message}`);
}

function text(file: string, data: Record<string, unknown>, key: string, nullable = false): string {
  const value = data[key];
  if (nullable && value === null) return value as unknown as string;
  if (typeof value !== 'string' || (!nullable && !value.trim())) fail(file, `"${key}" must be a non-empty string`);
  return value;
}

function meta(file: string, data: Record<string, unknown>, fileLocale: string): OverlayMeta {
  const { sourceLocale, sourceHash, status } = data;
  if (!isLocale(sourceLocale)) fail(file, '"sourceLocale" must be zh or en');
  if (fileLocale !== otherLocale(sourceLocale)) fail(file, `file locale must be ${otherLocale(sourceLocale)}`);
  if (typeof sourceHash !== 'string' || !/^[0-9a-f]{16}$/.test(sourceHash)) fail(file, '"sourceHash" must be 16 hex digits');
  if (status !== 'published' && status !== 'draft') fail(file, '"status" must be published or draft');
  return { sourceLocale, sourceHash, status };
}

function readJson(file: string): Record<string, unknown> {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail(file, (error as Error).message);
  }
}

function listFiles(dir: string, pattern: RegExp): Array<{ file: string; match: RegExpExecArray }> {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const match = pattern.exec(name);
      return match ? [{ file: path.join(dir, name), match }] : [];
    });
}

function readEntries<T>(
  root: string,
  name: string,
  parse: (file: string, entry: Record<string, unknown>, locale: Locale) => T
): Map<string, T> {
  const entries = new Map<string, T>();
  for (const { file, match } of listFiles(root, new RegExp(`^${name}\\.(zh|en)\\.json$`))) {
    for (const [id, entry] of Object.entries(readJson(file))) {
      if (entries.has(id)) fail(file, `duplicate entry ${id}`);
      entries.set(id, parse(`${file}#${id}`, entry as Record<string, unknown>, match[1] as Locale));
    }
  }
  return entries;
}

export function readOverlays(root = OVERLAY_ROOT): OverlayIndex {
  const posts = new Map<string, PostOverlay>();
  for (const { file, match } of listFiles(path.join(root, 'posts'), /^(.+)\.(zh|en)\.md$/)) {
    const { data, content } = matter(fs.readFileSync(file, 'utf8'));
    if (posts.has(match[1])) fail(file, 'duplicate post overlay');
    if (!content.trim()) fail(file, 'body must not be empty');
    posts.set(match[1], {
      ...meta(file, data, match[2]),
      title: text(file, data, 'title'),
      summary: text(file, data, 'summary'),
      content,
    });
  }

  let profile: ProfileOverlay | null = null;
  for (const { file, match } of listFiles(root, /^profile\.(zh|en)\.json$/)) {
    if (profile) fail(file, 'only one profile overlay is supported');
    const data = readJson(file);
    if (!Array.isArray(data.highlights)) fail(file, '"highlights" must be an array');
    profile = {
      ...meta(file, data, match[1]),
      bio: text(file, data, 'bio'),
      ctaLabel: text(file, data, 'ctaLabel', true),
      highlights: (data.highlights as Array<Record<string, unknown>>).map((h) => ({
        text: text(file, h, 'text'),
        label: text(file, h, 'label', true),
      })),
    };
  }

  const about = readEntries(root, 'about', (file, data, locale): AboutOverlay => {
    if (!data.content || typeof data.content !== 'object') fail(file, '"content" must be an object');
    return {
      ...meta(file, data, locale),
      title: text(file, data, 'title'),
      subtitle: text(file, data, 'subtitle', true),
      date_start: text(file, data, 'date_start', true),
      date_end: text(file, data, 'date_end', true),
      content: data.content as Record<string, unknown>,
    };
  });

  const collections = readEntries(root, 'collections', (file, data, locale): CollectionOverlay => ({
    ...meta(file, data, locale),
    title: text(file, data, 'title'),
    location: text(file, data, 'location'),
    description: text(file, data, 'description', true) ?? '',
  }));

  return { posts, profile, about, collections };
}

let cached: OverlayIndex | null = null;

/** Overlays are deployment files; re-read them on every call during development. */
export function getOverlays(): OverlayIndex {
  if (process.env.NODE_ENV !== 'production') return readOverlays();
  return (cached ??= readOverlays());
}
