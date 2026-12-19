import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { DbPost } from '../../lib/db/types.ts';
import { articleEmphasis } from '../../lib/article-emphasis.ts';
import { readOverlays } from '../../lib/i18n/overlay-store.ts';
import { localizePost } from '../../lib/i18n/translations.ts';
import { articleLabels } from '../../lib/portfolio.ts';
import { renderArticle } from '../../lib/markdown.ts';

test('emphasis uses the original words once and leaves the reference below the closing', async () => {
  const source = [
    '## Testing', 'I checked the first page.', 'The gap remained.',
    'I looked again. My next step is clear.', '[Paper](/about)',
  ].join('\n\n');
  const result = await renderArticle(source, 'en', [], {
    marks: ['The gap remained.'], bold: ['first page'], closing: 'My next step is clear.',
  });
  assert.ok(result.html.includes('I checked the <strong>first page</strong>.'));
  assert.ok(result.html.includes('<p><mark>The gap remained.</mark></p>'));
  assert.ok(result.html.includes('<p>I looked again.</p><p class="article-closing">My next step is clear.</p>'));
  assert.ok(result.html.endsWith('<p><a href="/en/about">Paper</a></p>'));
  assert.equal(result.html.match(/My next step/g)?.length, 1);
});

test('repeated or missing text and non-prose elements stay untouched', async () => {
  const source = [
    '## Title', 'Opening.', 'Twice.', 'Twice.', 'Again. Again.', '**Original.**',
    '[Website](/about)', '- A list item', '`code`', '{{recall-training}}', 'End.',
  ].join('\n\n');
  const original = await renderArticle(source, 'zh');
  const result = await renderArticle(source, 'zh', [], {
    marks: ['Title', 'Original.', 'Twice.', 'Again.', 'recall-training', '<script>'],
    bold: ['Website', 'list item', 'code'], closing: 'Opening.',
  });
  assert.deepEqual(result, original);
});

test('special characters stay escaped and the closing cannot swallow subsequent prose', async () => {
  const result = await renderArticle('A & B\n\nSome text. More text.', 'en', [], {
    marks: ['A & B'], bold: [], closing: 'Some text.',
  });
  assert.match(result.html, /<mark>A (?:&#x26;|&amp;) B<\/mark>/);
  assert.ok(result.html.endsWith('<p>Some text. More text.</p>'));
});

const snapshot = process.env.I18N_SNAPSHOT;
test('reviewed passages match both languages without changing words, structure or figures', { skip: !snapshot }, async () => {
  const posts: DbPost[] = JSON.parse(fs.readFileSync(snapshot!, 'utf8')).posts;
  const overlays = readOverlays().posts;
  for (const source of posts.filter((p) => !p.draft)) {
    for (const locale of ['zh', 'en'] as const) {
      const view = localizePost(source, overlays.get(source.id), locale);
      assert.ok(view);
      const selection = articleEmphasis(view);
      if (!selection) continue; // New or revised posts start without curated passages.
      const key = locale + '/' + source.slug;
      const labels = articleLabels(view);
      const original = await renderArticle(view.content, locale, labels);
      const rendered = await renderArticle(view.content, locale, labels, selection);
      assert.deepEqual(rendered.headings, original.headings, key);
      assert.equal(rendered.minutes, original.minutes, key);
      assert.equal(rendered.html.match(/class="article-closing"/g)?.length, 1, key);
      assert.ok(rendered.html.includes('<p class="article-closing">' + selection.closing + '</p>'), key);
      let restored = rendered.html.replace('</p><p class="article-closing">', locale === 'en' ? ' ' : '');
      for (const [tag, quotes] of [['mark', selection.marks], ['strong', selection.bold]] as const) {
        for (const quote of quotes) {
          const wrapped = '<' + tag + '>' + quote + '</' + tag + '>';
          assert.ok(restored.includes(wrapped), key + ' missing ' + quote);
          restored = restored.replace(wrapped, quote);
        }
      }
      assert.equal(restored, original.html, key);
      assert.equal(articleEmphasis({ ...view, source: { ...source, draft: true } }), undefined);
      assert.equal(articleEmphasis({ ...view, source: { ...source, content: 'New version' } }), undefined);
    }
  }
});
