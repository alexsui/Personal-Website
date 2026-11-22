import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  availableLocales,
  localizeAbout,
  localizeAboutSection,
  localizeCollection,
  localizePost,
  localizeProfile,
  sourceHashFor,
  translationNotice,
  translationState,
} from '../../lib/i18n/translations.ts';
import * as f from './fixtures.ts';

test('a published, current translation is shown alongside the source', () => {
  const source = f.post();
  const overlay = f.postOverlay(source);
  assert.equal(translationState('post', source, overlay, 'zh'), 'source');
  assert.equal(translationState('post', source, overlay, 'en'), 'fresh');
  assert.deepEqual(availableLocales('post', source, overlay), ['zh', 'en']);
  assert.equal(localizePost(source, overlay, 'en')?.title, 'After the CTR lift');
  assert.equal(localizePost(source, overlay, 'zh')?.title, source.title);
});

test('missing, draft and stale translations are never shown, and the source stays available', () => {
  const source = f.post();
  const cases = {
    missing: undefined,
    draft: f.postOverlay(source, { status: 'draft' }),
    stale: f.postOverlay(source, { sourceHash: '0000000000000000' }),
  };
  for (const [expected, overlay] of Object.entries(cases)) {
    assert.equal(translationState('post', source, overlay, 'en'), expected);
    assert.equal(localizePost(source, overlay, 'en'), null, expected);
    assert.deepEqual(availableLocales('post', source, overlay), ['zh'], expected);
    assert.equal(localizePost(source, overlay, 'zh')?.content, source.content, expected);
  }
});

test('changing a shared fact such as a number in the source retires the translation', () => {
  const original = f.post();
  const overlay = f.postOverlay(original);
  const edited = { ...original, content: original.content.replace('6.75%', '7.10%') };
  assert.equal(translationState('post', edited, overlay, 'en'), 'stale');
  assert.equal(localizePost(edited, overlay, 'en'), null);
  const retitled = { ...original, summary: 'CTR 相對提升 7%。' };
  assert.equal(translationState('post', retitled, overlay, 'en'), 'stale');
});

test('freshness ignores timestamps, tags and other non-translated fields', () => {
  const original = f.post();
  const overlay = f.postOverlay(original);
  const touched = { ...original, updated_at: '2027-01-01T00:00:00Z', tags: ['product'], cover_url: '/x.png', slug: 'renamed' };
  assert.equal(translationState('post', touched, overlay, 'en'), 'fresh');
  assert.equal(sourceHashFor('post', touched), sourceHashFor('post', original));
  // Line-ending differences from different editors do not count as edits.
  assert.equal(sourceHashFor('post', { ...original, content: original.content.replace(/\n/g, '\r\n') }), sourceHashFor('post', original));
});

test('draft posts exist only in their source language, even with a current translation', () => {
  const draft = f.post({ draft: true });
  const overlay = f.postOverlay(draft);
  assert.deepEqual(availableLocales('post', draft, overlay), ['zh']);
  assert.equal(localizePost(draft, overlay, 'en'), null);
});

test('an overlay can declare an English source, which flips the translated language', () => {
  const english = f.post({ title: 'Notes', summary: 'Summary', content: 'Body' });
  const overlay = f.postOverlay(english, { sourceLocale: 'en', title: '筆記', summary: '摘要', content: '內文' });
  assert.equal(translationState('post', english, overlay, 'en'), 'source');
  assert.equal(localizePost(english, overlay, 'zh')?.title, '筆記');
});

test('localizing never mutates the source record or the overlay, and keeps the raw record for editors', () => {
  const sources = f.deepFreeze({
    post: f.post(),
    profile: f.profile(),
    about: f.aboutSection(),
    collection: f.collection(),
  });
  const before = structuredClone(sources);
  const postOverlay = f.deepFreeze(f.postOverlay(sources.post));
  const profileOverlay = f.deepFreeze(f.profileOverlay(sources.profile));
  const aboutOverlay = f.deepFreeze(f.aboutOverlay(sources.about));
  const collectionOverlay = f.deepFreeze(f.collectionOverlay(sources.collection));

  for (const locale of ['zh', 'en'] as const) {
    const views = [
      localizePost(sources.post, postOverlay, locale),
      localizeProfile(sources.profile, profileOverlay, locale),
      localizeAboutSection(sources.about, aboutOverlay, locale),
      localizeCollection(sources.collection, collectionOverlay, locale),
    ];
    assert.equal(views[0]?.source, sources.post);
    assert.equal(views[1]?.source, sources.profile);
    assert.equal(views[2]?.source, sources.about);
    assert.equal(views[3]?.source, sources.collection);
    // Mutating a view's own fields must not reach the source.
    const about = localizeAboutSection(sources.about, aboutOverlay, locale)!;
    (about.content.bullets as string[]).push('x');
  }
  assert.deepEqual(sources, before);
});

test('translated About sections take text from the overlay and shared fields from the source', () => {
  const section = f.aboutSection();
  const view = localizeAboutSection(section, f.aboutOverlay(section), 'zh')!;
  assert.deepEqual(view.content, { bullets: ['CTR 提升 **6.75%**。'], location: '台北', logo_url: '/images/companies/momo.png' });
  assert.equal(view.date_end, '至今');
  assert.equal(view.source.url, 'https://example.com/momo');
});

test('a translated About page appears only when every section is current', () => {
  const a = f.aboutSection();
  const b = f.aboutSection({ id: 'about-2', title: 'E.SUN Bank', content: { bullets: ['91%'] } });
  const current = new Map([[a.id, f.aboutOverlay(a)], [b.id, f.aboutOverlay(b, { title: '玉山銀行' })]]);
  assert.equal(localizeAbout([a, b], current, 'zh')?.length, 2);
  const editedB = { ...b, content: { bullets: ['92%'] } };
  assert.equal(localizeAbout([a, editedB], current, 'zh'), null);
  assert.equal(localizeAbout([a, editedB], current, 'en')?.length, 2);
  // A newly added, untranslated section also hides the translated page.
  assert.equal(localizeAbout([a, b, f.aboutSection({ id: 'new' })], current, 'zh'), null);
});

test('profile translation keeps highlight links from the source', () => {
  const source = f.profile();
  const view = localizeProfile(source, f.profileOverlay(source), 'zh')!;
  assert.deepEqual(view.highlights, [{ text: '在 momo 讓 CTR 相對提升 6.75%。', label: 'momo', url: 'https://example.com/momo' }]);
  const edited = { ...source, highlights: [...source.highlights, { text: 'New highlight' }] };
  assert.equal(localizeProfile(edited, f.profileOverlay(source), 'zh'), null);
});

test('admins get a notice exactly when the translation is hidden', () => {
  const source = f.post();
  assert.equal(translationNotice('post', source, f.postOverlay(source)), null);
  assert.match(translationNotice('post', source, f.postOverlay(source, { sourceHash: 'ffffffffffffffff' }))!, /English translation is out of date/);
  assert.match(translationNotice('collection', f.collection(), undefined)!, /Chinese translation is missing/);
});
