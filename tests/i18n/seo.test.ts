import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSitemap } from '../../lib/i18n/availability.ts';
import { createPageMetadata, languageAlternates, unavailableMetadata } from '../../lib/seo.ts';
import * as f from './fixtures.ts';

const SITE = 'https://samueltoh.dev';

test('each language version is canonical to itself with reciprocal hreflang', () => {
  for (const locale of ['zh', 'en'] as const) {
    const meta = createPageMetadata({
      locale,
      title: 'T',
      description: 'D',
      path: '/blog/ctr-lift',
      available: ['zh', 'en'],
      siteName: 'S',
    });
    assert.equal(meta.alternates?.canonical, `${SITE}/${locale}/blog/ctr-lift`);
    assert.deepEqual(meta.alternates?.languages, {
      'zh-Hant': `${SITE}/zh/blog/ctr-lift`,
      en: `${SITE}/en/blog/ctr-lift`,
      'x-default': `${SITE}/en/blog/ctr-lift`,
    });
    assert.equal((meta.openGraph as { locale?: string }).locale, locale === 'zh' ? 'zh_TW' : 'en_US');
  }
});

test('single-language pages advertise no alternates', () => {
  const meta = createPageMetadata({ locale: 'zh', title: 'T', description: 'D', path: '/blog/x', available: ['zh'], siteName: 'S' });
  assert.equal(meta.alternates?.canonical, `${SITE}/zh/blog/x`);
  assert.equal(meta.alternates?.languages, undefined);
  assert.equal((meta.openGraph as { alternateLocale?: unknown }).alternateLocale, undefined);
});

test('every published language pair uses its English page as x-default', () => {
  for (const path of ['/', '/about', '/blog', '/contact', '/blog/faircdsr', '/projects/alishan']) {
    const english = `${SITE}/en${path === '/' ? '' : path}`;
    const languages = languageAlternates(path, ['zh', 'en']);
    assert.equal(languages?.['x-default'], english);
    assert.equal(languages?.en, english);
  }
  for (const available of [[], ['zh'], ['en']] as const) {
    assert.equal(languageAlternates('/', available), undefined);
    assert.equal(languageAlternates('/blog/x', available), undefined);
  }
});

test('unavailable language versions are noindex without canonical or alternates', () => {
  const meta = unavailableMetadata('Not available');
  assert.deepEqual(meta.robots, { index: false, follow: true });
  assert.equal(meta.alternates, undefined);
});

test('sitemap lists only published language versions, with reciprocal alternates', () => {
  const fresh = f.post();
  const stale = f.post({ id: 'post-2', slug: 'stale' });
  const draft = f.post({ id: 'post-3', slug: 'draft', draft: true });
  const untranslatedAlbum = f.collection({ id: 'c-2', slug: 'okinawa' });
  const album = f.collection();
  const profile = f.profile();
  const about = [f.aboutSection()];
  const overlays = f.overlays({
    posts: new Map([
      [fresh.id, f.postOverlay(fresh)],
      [stale.id, f.postOverlay(stale, { sourceHash: '0000000000000000' })],
      [draft.id, f.postOverlay(draft)],
    ]),
    profile: f.profileOverlay(profile),
    about: new Map([[about[0].id, f.aboutOverlay(about[0])]]),
    collections: new Map([[album.id, f.collectionOverlay(album)]]),
  });
  const map = buildSitemap({ posts: [fresh, stale, draft], collections: [album, untranslatedAlbum], profile, about, overlays });
  const urls = map.map((e) => e.url);
  const byUrl = new Map(map.map((e) => [e.url, e]));

  for (const path of ['', '/about', '/blog', '/projects', '/contact', '/blog/ctr-lift', '/projects/alishan']) {
    assert.ok(urls.includes(`${SITE}/zh${path}`), path);
    assert.ok(urls.includes(`${SITE}/en${path}`), path);
    for (const locale of ['zh', 'en']) {
      assert.equal(byUrl.get(`${SITE}/${locale}${path}`)?.alternates?.languages?.['x-default'], `${SITE}/en${path}`);
    }
  }
  // Stale translation: only the source language, and no hreflang.
  assert.ok(urls.includes(`${SITE}/zh/blog/stale`));
  assert.ok(!urls.includes(`${SITE}/en/blog/stale`));
  assert.equal(byUrl.get(`${SITE}/zh/blog/stale`)?.alternates, undefined);
  // Drafts never appear in any language.
  assert.ok(!urls.some((u) => u.includes('/blog/draft')));
  // Untranslated album: English source only.
  assert.ok(urls.includes(`${SITE}/en/projects/okinawa`));
  assert.ok(!urls.includes(`${SITE}/zh/projects/okinawa`));
  // No legacy, unprefixed URLs.
  assert.ok(urls.every((u) => /^https:\/\/samueltoh\.dev\/(zh|en)(\/|$)/.test(u)));

  // Sitemap alternates match page metadata for the same page.
  const meta = createPageMetadata({ locale: 'en', title: 'T', description: 'D', path: '/blog/ctr-lift', available: ['zh', 'en'], siteName: 'S' });
  assert.deepEqual(byUrl.get(`${SITE}/en/blog/ctr-lift`)?.alternates?.languages, meta.alternates?.languages);
});

test('a stale About or profile translation drops the Chinese page from the sitemap', () => {
  const profile = f.profile();
  const about = [f.aboutSection()];
  const overlays = f.overlays({
    profile: f.profileOverlay(profile, { sourceHash: '0000000000000000' }),
    about: new Map([[about[0].id, f.aboutOverlay(about[0], { status: 'draft' })]]),
  });
  const urls = buildSitemap({ posts: [], collections: [], profile, about, overlays }).map((e) => e.url);
  assert.ok(!urls.includes(`${SITE}/zh`));
  assert.ok(!urls.includes(`${SITE}/zh/about`));
  assert.ok(urls.includes(`${SITE}/en`));
  assert.ok(urls.includes(`${SITE}/en/about`));
  assert.ok(urls.includes(`${SITE}/zh/blog`));
});
