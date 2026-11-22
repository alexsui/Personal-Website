import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  legacyRedirectPath,
  localizeHref,
  negotiateLocale,
  newRecordPath,
  proxyDecision,
  stripLocale,
  switchLocaleHref,
} from '../../lib/i18n/paths.ts';

test('internal page links gain the locale prefix and keep query and fragment', () => {
  assert.equal(localizeHref('/', 'zh'), '/zh');
  assert.equal(localizeHref('/about', 'en'), '/en/about');
  assert.equal(localizeHref('/blog?category=product', 'zh'), '/zh/blog?category=product');
  assert.equal(localizeHref('/#photography', 'en'), '/en#photography');
  assert.equal(localizeHref('/blog/post#impression-timeline', 'zh'), '/zh/blog/post#impression-timeline');
});

test('already localized links switch language instead of stacking prefixes', () => {
  assert.equal(localizeHref('/zh/blog/post', 'en'), '/en/blog/post');
  assert.equal(localizeHref('/en', 'zh'), '/zh');
  // A segment that merely starts with a locale code is a normal path.
  assert.equal(localizeHref('/english-notes', 'zh'), '/zh/english-notes');
});

test('external URLs, fragments, API routes and files are left alone', () => {
  for (const href of [
    'https://ieeexplore.ieee.org/document/11048721',
    'http://example.com/about',
    '//cdn.example.com/x.js',
    'mailto:hi@example.com',
    '#section',
    '?tag=x',
    '/api/auth/session',
    '/api',
    '/_next/static/chunk.js',
    '/images/blog/faircdsr/system-overview.png',
    '/sitemap.xml',
    '/robots.txt',
  ]) {
    assert.equal(localizeHref(href, 'zh'), href, href);
  }
});

test('stripLocale only recognises supported locales', () => {
  assert.deepEqual(stripLocale('/zh/blog'), { locale: 'zh', rest: '/blog' });
  assert.deepEqual(stripLocale('/en'), { locale: 'en', rest: '/' });
  assert.deepEqual(stripLocale('/fr/blog'), { locale: null, rest: '/fr/blog' });
});

test('switching language keeps the page, safe filters and a simple fragment', () => {
  assert.equal(switchLocaleHref('/zh/blog', '?category=product&utm_source=x', '', 'en'), '/en/blog?category=product');
  assert.equal(switchLocaleHref('/en/blog', '?tag=reflection', '#top', 'zh'), '/zh/blog?tag=reflection#top');
  assert.equal(
    switchLocaleHref('/zh/blog/impression-data', '', '#impression-timeline', 'en'),
    '/en/blog/impression-data#impression-timeline'
  );
  assert.equal(switchLocaleHref('/en/about', '', '#"><script>', 'zh'), '/zh/about');
  assert.equal(switchLocaleHref('/en', '', '', 'zh'), '/zh');
});

test('legacy URLs map to their language versions', () => {
  assert.equal(legacyRedirectPath('/blog/faircdsr'), '/zh/blog/faircdsr');
  assert.equal(legacyRedirectPath('/about'), '/en/about');
  assert.equal(legacyRedirectPath('/blog'), '/en/blog');
  assert.equal(legacyRedirectPath('/projects'), '/en/projects');
  assert.equal(legacyRedirectPath('/projects/Tamsui'), '/en/projects/Tamsui');
  assert.equal(legacyRedirectPath('/contact'), '/en/contact');
});

test('localized, API, asset and unknown paths are never redirected (no loops)', () => {
  for (const path of ['/zh', '/en/blog', '/zh/blog/faircdsr', '/api/upload', '/images/profile.jpg', '/sitemap.xml', '/blog/a/b', '/unknown']) {
    assert.equal(legacyRedirectPath(path), null, path);
  }
  // Every redirect target is itself left alone.
  for (const path of ['/about', '/blog', '/blog/x', '/projects', '/projects/x', '/contact']) {
    assert.equal(legacyRedirectPath(legacyRedirectPath(path)!), null, path);
  }
});

test('the bare domain picks the saved choice, then browser preference, then English', () => {
  assert.equal(negotiateLocale('zh', 'en-US,en;q=0.9'), 'zh');
  assert.equal(negotiateLocale(undefined, 'zh-TW,zh;q=0.9,en;q=0.8'), 'zh');
  assert.equal(negotiateLocale(undefined, 'zh-CN'), 'zh');
  assert.equal(negotiateLocale(undefined, 'en;q=0.5,zh-TW;q=0.9'), 'zh');
  assert.equal(negotiateLocale(undefined, 'fr-FR,en;q=0.7,zh;q=0.6'), 'en');
  assert.equal(negotiateLocale('fr', 'ja'), 'en');
  assert.equal(negotiateLocale(undefined, null), 'en');
  assert.equal(negotiateLocale(undefined, 'zh;q=0,en'), 'en');
});

test('the proxy negotiates the root, redirects legacy URLs and 404s unsupported languages only', () => {
  assert.deepEqual(proxyDecision('/'), { type: 'negotiate' });
  assert.deepEqual(proxyDecision('/blog/faircdsr'), { type: 'redirect', pathname: '/zh/blog/faircdsr' });
  for (const path of ['/fr', '/fr/blog', '/xx/about', '/zhx', '/english']) {
    assert.deepEqual(proxyDecision(path), { type: 'not-found' }, path);
  }
  for (const path of ['/zh', '/en/blog/x', '/zh/nope', '/api/auth/session', '/_next/static/a.js', '/images/profile.jpg', '/sitemap.xml', '/robots.txt']) {
    assert.deepEqual(proxyDecision(path), { type: 'next' }, path);
  }
});

test('newly created records open in their source language, where they are editable', () => {
  // A new article is written in Chinese and a new album in English, whichever UI created them.
  assert.equal(newRecordPath('post', 'new-notes'), '/zh/blog/new-notes');
  assert.equal(newRecordPath('collection', 'kyoto'), '/en/projects/kyoto');
});
