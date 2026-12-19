import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import matter from 'gray-matter';
import type { DbPost, DbProfile } from '../../lib/db/types.ts';
import { localizePost, localizeProfile } from '../../lib/i18n/translations.ts';
import { readOverlays } from '../../lib/i18n/overlay-store.ts';
import { articleLabels, selectHighlights, selectWriting } from '../../lib/portfolio.ts';
import { renderArticle } from '../../lib/markdown.ts';
import { createPageMetadata, socialImage } from '../../lib/seo.ts';
import { post, postOverlay } from './fixtures.ts';

test('selected writing preserves original titles, excludes drafts, and drops copy after a revision', () => {
  const updated = post({ slug: 'ctr-improvement-and-business-metrics', title: 'Updated title' });
  const draft = post({ slug: 'draft', draft: true });
  const other = post({ slug: 'other' });
  const views = [other, draft, updated].map((p) => localizePost(p, undefined, 'zh')!);
  const entries = selectWriting(views, 'zh');
  assert.deepEqual(entries.map((entry) => entry.slug), [updated.slug, other.slug]);
  assert.equal(entries[0].lead, undefined);
  assert.equal(entries[0].title, updated.title);
  assert.deepEqual(selectWriting(views, 'en'), []);
  assert.equal(localizePost(updated, postOverlay(updated, { sourceHash: '0000000000000000' }), 'en'), null);
});

test('localized contents use stable section anchors, sanitized text, links and standalone figures', async () => {
  const result = await renderArticle('## A **heading**\n\n[About](/about)\n\n{{recall-outcomes}}\n\n## B\n\n<script>bad()</script>', 'zh');
  assert.deepEqual(result.headings, [{ id: 'section-1', title: 'A heading' }, { id: 'section-2', title: 'B' }]);
  assert.match(result.html, /<h2 id="section-1">/);
  assert.match(result.html, /href="\/zh\/about"/);
  assert.ok(result.html.includes('<p>{{recall-outcomes}}</p>'));
  assert.doesNotMatch(result.html, /script|bad\(/);
  assert.equal((await renderArticle('文'.repeat(401))).minutes, 2);
  assert.equal((await renderArticle('test '.repeat(221))).minutes, 2);
  assert.equal((await renderArticle('A\n\n---\n\nB', 'en', ['One', 'Two'])).headings.length, 0);
});

test('both languages have correctly sized share previews, custom covers take priority', () => {
  for (const locale of ['zh', 'en'] as const) {
    for (const card of ['ranking', 'review', 'home'] as const) {
      const file = fs.readFileSync('public' + new URL(socialImage(locale, card)).pathname);
      assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1200, 627]);
      const args = { locale, card, title: 'T', description: 'D', path: '/', available: [locale], siteName: 'S' };
      const meta = createPageMetadata(args);
      assert.deepEqual(meta.openGraph?.images, meta.twitter?.images);
      assert.deepEqual(createPageMetadata({ ...args, image: '/cover.jpg' }).openGraph?.images, [{ url: '/cover.jpg', alt: 'T' }]);
    }
  }
});

const snapshotFile = process.env.I18N_SNAPSHOT;
test('homepage distinguishes ranking and retrieval results and preserves profile links', { skip: !snapshotFile }, () => {
  const { profile } = JSON.parse(fs.readFileSync(snapshotFile!, 'utf8'));
  const source: DbProfile = Array.isArray(profile) ? profile[0] : profile;
  const overlay = readOverlays().profile;
  assert.deepEqual(selectHighlights(null), []);
  for (const locale of ['zh', 'en'] as const) {
    const view = localizeProfile(source, overlay, locale);
    assert.ok(view);
    const items = selectHighlights(view);
    assert.deepEqual(items.map(({ label, url }) => [label, url]), view.highlights.map(({ label, url }) => [label, url]));
    assert.deepEqual(items.filter(h => h.label !== 'momo'), view.highlights.filter(h => h.label !== 'momo'));
    const text = items.find(h => h.label === 'momo')?.text ?? '';
    assert.doesNotMatch(text, /A\/B|每人平均廣告花費|ad spend per user/i);
    assert.match(text, locale === 'zh'
      ? /排序模型.*點擊率相對提升 6\.75%.*召回.*篩選.*商品頁廣告營收提升 39%/
      : /ranking model.*6\.75% lift in CTR.*retrieval and filtering.*39% lift in product-page ad revenue/);
  }
  const updated = localizeProfile({ ...source, highlights: [{ label: 'momo', text: 'Updated work' }] }, overlay, 'en');
  assert.equal(selectHighlights(updated)[0].text, 'Updated work');
});

test('the reviewed essays have matching section links and published story titles', { skip: !snapshotFile }, async () => {
  const posts: DbPost[] = JSON.parse(fs.readFileSync(snapshotFile!, 'utf8')).posts;
  const { posts: overlays } = readOverlays();
  for (const p of posts.filter((row) => !row.draft)) {
    const sections = [];
    for (const locale of ['zh', 'en'] as const) {
      const view = localizePost(p, overlays.get(p.id), locale);
      assert.ok(view);
      const [entry] = selectWriting([view], locale);
      assert.equal(entry.title, view.title);
      if (entry.lead) {
        const file = locale === 'zh' ? 'content/posts/' + p.slug + '.md' : 'content/i18n/posts/' + p.id + '.en.md';
        assert.equal(entry.title, matter.read(file).data.title, 'share card title matches ' + entry.slug);
      }
      if (entry.slug.startsWith('ctr-')) assert.doesNotMatch(entry.lead ?? '', /抽樣|sample/i);
      const data = await renderArticle(view.content, locale, articleLabels(view));
      sections.push(data.headings.map((h) => h.id));
    }
    assert.deepEqual(sections[0], sections[1], p.slug);
  }
});
