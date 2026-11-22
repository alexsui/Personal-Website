import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readOverlays } from '../../lib/i18n/overlay-store.ts';
import { otherLocale } from '../../lib/i18n/config.ts';
import { sourceLocaleOf, translationState } from '../../lib/i18n/translations.ts';

const overlays = readOverlays();

// readOverlays() above already validated every file (locale, hash, status, required text).
test('every kind of public content has translation overlays', () => {
  assert.ok(overlays.posts.size > 0);
  assert.ok(overlays.profile);
  assert.ok(overlays.about.size > 0);
  assert.ok(overlays.collections.size > 0);
});

const FIGURES = new Set(['impression-timeline', 'recall-candidates', 'recall-training', 'recall-calibration', 'recall-outcomes']);

test('translated articles read in their target language and only use known figures', () => {
  for (const [id, overlay] of overlays.posts) {
    const text = overlay.title + overlay.summary + overlay.content;
    if (overlay.sourceLocale === 'zh') assert.ok(!/[\u3400-\u9fff]/.test(text), `${id} contains Chinese text`);
    for (const [, name] of overlay.content.matchAll(/\{\{([a-z-]+)\}\}/g)) {
      assert.ok(FIGURES.has(name), `${id} uses unknown figure ${name}`);
    }
    // House style for article prose: no semicolons.
    assert.ok(!/[;；]/.test(text), `${id} contains a semicolon`);
  }
});

function withOverlay(files: Record<string, string>, run: (root: string) => void) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-'));
  try {
    for (const [name, body] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
      fs.writeFileSync(path.join(root, name), body);
    }
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('malformed overlays fail loudly instead of rendering', () => {
  const post = (front: string) => ({ 'posts/p.en.md': `---\n${front}\n---\nBody\n` });
  const good = 'sourceLocale: zh\nsourceHash: "0123456789abcdef"\nstatus: published\ntitle: T\nsummary: S';
  withOverlay(post(good), (root) => assert.equal(readOverlays(root).posts.get('p')?.content, 'Body\n'));
  withOverlay(post(good.replace('zh', 'en')), (root) => assert.throws(() => readOverlays(root), /file locale must be zh/));
  withOverlay(post(good.replace('0123456789abcdef', 'abc')), (root) => assert.throws(() => readOverlays(root), /sourceHash/));
  withOverlay(post(good.replace('published', 'live')), (root) => assert.throws(() => readOverlays(root), /status/));
  withOverlay(post(good.replace('title: T', 'title: ""')), (root) => assert.throws(() => readOverlays(root), /title/));
});

// Coverage against the published source. Pass a public export with I18N_SNAPSHOT=file.json
// (the repository never stores one); `npm run i18n -- status` checks the live database.
const snapshotFile = process.env.I18N_SNAPSHOT;
test('every published record has a current translation', { skip: !snapshotFile && 'set I18N_SNAPSHOT to check' }, () => {
  const data = JSON.parse(fs.readFileSync(snapshotFile!, 'utf8'));
  const profile = Array.isArray(data.profile) ? data.profile[0] : data.profile;
  const records = [
    ...data.posts.filter((p: { draft: boolean }) => !p.draft).map((r: { id: string }) => ['post', r, overlays.posts.get(r.id)] as const),
    ['profile', profile, overlays.profile] as const,
    ...data.about_sections.map((r: { id: string }) => ['about', r, overlays.about.get(r.id)] as const),
    ...data.collections.map((r: { id: string }) => ['collection', r, overlays.collections.get(r.id)] as const),
  ];
  for (const [kind, record, overlay] of records) {
    const target = otherLocale(sourceLocaleOf(kind, overlay));
    assert.equal(translationState(kind, record, overlay, target), 'fresh', `${kind} ${record.id ?? ''}`);
  }
});
