// Translation maintenance. See docs/bilingual-content.md.
//   npm run i18n -- status                 compare overlays with the published database
//   npm run i18n -- source post <id>       print the published source fields to translate from
//   npm run i18n -- stamp post <id>        record the reviewed source hash in the overlay
// Add --snapshot <file.json> to read a public export instead of the database.
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { otherLocale } from '../lib/i18n/config.ts';
import { OVERLAY_ROOT, readOverlays } from '../lib/i18n/overlay-store.ts';
import {
  sourceFields,
  sourceHashFor,
  sourceLocaleOf,
  translationState,
  type ContentKind,
} from '../lib/i18n/translations.ts';
import type { DbAboutSection, DbCollection, DbPost, DbProfile } from '../lib/db/types.ts';

type Sources = { posts: DbPost[]; profile: DbProfile | null; about: DbAboutSection[]; collections: DbCollection[] };

async function loadSources(snapshot?: string): Promise<Sources> {
  if (snapshot) {
    const data = JSON.parse(fs.readFileSync(snapshot, 'utf8'));
    const profile = Array.isArray(data.profile) ? data.profile[0] : data.profile;
    return {
      posts: (data.posts ?? []).filter((p: DbPost) => p.draft === false),
      profile: profile ?? null,
      about: data.about_sections ?? [],
      collections: data.collections ?? [],
    };
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Set the public Supabase URL and anon key (for example in .env.local), or pass --snapshot.');
  // The anon client only sees published rows, which is all a translation may use.
  const db = createClient(url, key);
  const read = async <T>(query: PromiseLike<{ data: T | null; error: unknown }>) => {
    const { data, error } = await query;
    if (error) throw error;
    return data;
  };
  const [posts, profile, about, collections] = await Promise.all([
    read<DbPost[]>(db.from('posts').select('*').eq('draft', false)),
    // Only the translated profile fields are requested (no contact details).
    read<Pick<DbProfile, 'bio' | 'cta' | 'highlights'>[]>(db.from('profile').select('bio, cta, highlights').limit(1)),
    read<DbAboutSection[]>(db.from('about_sections').select('*').order('sort_order')),
    read<DbCollection[]>(db.from('collections').select('*').order('date', { ascending: false })),
  ]);
  return { posts: posts ?? [], profile: (profile?.[0] as DbProfile | undefined) ?? null, about: about ?? [], collections: collections ?? [] };
}

function records(sources: Sources) {
  const overlays = readOverlays();
  return [
    ...sources.posts.map((r) => ({ kind: 'post' as const, id: r.id, name: r.slug, record: r, overlay: overlays.posts.get(r.id) })),
    ...(sources.profile
      ? [{ kind: 'profile' as const, id: 'profile', name: 'profile', record: sources.profile, overlay: overlays.profile }]
      : []),
    ...sources.about.map((r) => ({ kind: 'about' as const, id: r.id, name: `${r.type}: ${r.title}`, record: r, overlay: overlays.about.get(r.id) })),
    ...sources.collections.map((r) => ({ kind: 'collection' as const, id: r.id, name: r.slug, record: r, overlay: overlays.collections.get(r.id) })),
  ];
}

function find(sources: Sources, kind: string, id: string) {
  const item = records(sources).find((r) => r.kind === kind && (r.id === id || r.name === id));
  if (!item) throw new Error(`No published ${kind} with id or slug ${id}`);
  return item;
}

function stamp(kind: ContentKind, id: string, locale: string, hash: string) {
  if (kind === 'post') {
    const file = path.join(OVERLAY_ROOT, 'posts', `${id}.${locale}.md`);
    const raw = fs.readFileSync(file, 'utf8');
    if (!/^sourceHash: .*$/m.test(raw)) throw new Error(`${file} has no sourceHash line`);
    fs.writeFileSync(file, raw.replace(/^sourceHash: .*$/m, `sourceHash: "${hash}"`));
    return file;
  }
  const file = path.join(OVERLAY_ROOT, `${kind === 'collection' ? 'collections' : kind}.${locale}.json`);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const entry = kind === 'profile' ? data : data[id];
  if (!entry) throw new Error(`${file} has no entry for ${id}`);
  entry.sourceHash = hash;
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
  return file;
}

async function main() {
  const args = process.argv.slice(2);
  const snapshotIndex = args.indexOf('--snapshot');
  const snapshot = snapshotIndex >= 0 ? args.splice(snapshotIndex, 2)[1] : undefined;
  const [command, kind, id] = args;
  const sources = await loadSources(snapshot);

  if (command === 'status') {
    let incomplete = 0;
    for (const item of records(sources)) {
      const sourceLocale = sourceLocaleOf(item.kind, item.overlay);
      const target = otherLocale(sourceLocale);
      const state = translationState(item.kind, item.record as never, item.overlay, target);
      if (state !== 'fresh') incomplete++;
      const hash = sourceHashFor(item.kind, item.record as never);
      console.log(`${state.padEnd(7)} ${item.kind.padEnd(10)} ${sourceLocale}->${target} ${hash} ${item.id} ${item.name}`);
    }
    console.log(incomplete ? `\n${incomplete} translation(s) need work.` : '\nAll published content has a current translation.');
    process.exitCode = incomplete ? 1 : 0;
    return;
  }
  if ((command === 'source' || command === 'stamp') && kind && id) {
    const item = find(sources, kind, id);
    const target = otherLocale(sourceLocaleOf(item.kind, item.overlay));
    if (command === 'source') {
      const fields = (sourceFields[item.kind] as (r: unknown) => unknown)(item.record);
      console.log(JSON.stringify({ kind: item.kind, id: item.id, target, sourceHash: sourceHashFor(item.kind, item.record as never), fields }, null, 2));
    } else {
      console.log(`Stamped ${stamp(item.kind, item.id, target, sourceHashFor(item.kind, item.record as never))}`);
    }
    return;
  }
  console.error('Usage: npm run i18n -- <status | source <kind> <id> | stamp <kind> <id>> [--snapshot file.json]');
  process.exitCode = 2;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
