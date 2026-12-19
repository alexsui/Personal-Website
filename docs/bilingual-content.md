# Bilingual content

The site is published in Traditional Chinese (`/zh`) and English (`/en`). The database holds each
record once, in its source language. Translations live in this repository as overlays, and a
translation is shown only while it still matches the published source.

Read `.agents/skills/bilingual-content/SKILL.md` before changing public content.

## Where text lives

| Text | Source | Translation |
| --- | --- | --- |
| Articles | `posts` table (Chinese) | `content/i18n/posts/<post id>.en.md` |
| Home introduction and highlights | `profile` table (English) | `content/i18n/profile.zh.json` |
| About sections | `about_sections` table (English) | `content/i18n/about.zh.json`, keyed by section id |
| Album title, location, description | `collections` table (English) | `content/i18n/collections.zh.json`, keyed by album id |
| Interface text, page metadata, About intro | `lib/i18n/dictionaries/{en,zh}.ts` | same files |
| Figures inside articles | `components/blog/{ImpressionTimeline,ProductVisit,RecallFigures}.tsx` | `copy` objects in those files |

Overlays are keyed by database id, so renaming a slug does not break them. Each overlay records:

- `sourceLocale`: the language the database record is written in (`zh` for articles, `en` otherwise).
  An English-language article would use an overlay named `<id>.zh.md` with `sourceLocale: en`.
- `sourceHash`: a hash of the source fields the translation was made from (see
  `sourceFields` in `lib/i18n/translations.ts`). Timestamps, tags, slugs, URLs and images are excluded.
- `status`: `published` or `draft`.

## When a translation is shown

A language version is public only when all of these hold:

1. The source is public (articles: `draft = false`).
2. The overlay has `status: published`.
3. `sourceHash` equals the hash of the current published source.

Otherwise that language has no version of the page. The page in the other language
shows a short "not available" notice with a link to the original, marked `noindex`. The listing
pages, home page, sitemap and hreflang all leave it out. The source-language version stays
published. The Chinese About page and Chinese home introduction need every section or profile
field to be current. Signed-in admins see an English note wherever a translation is hidden.

Editing a source record in the admin panel changes the hash, so its translation is withdrawn until
someone reviews it. This is deliberate. It stops a translation from contradicting edited facts
such as numbers or dates.

## Updating a translation

Commands read the published rows with the public (anon) Supabase key from `.env.local`, which is
the same data visitors see. Never translate from local drafts in `content/posts` or previews.

```bash
npm run i18n -- status                      # fresh / stale / missing / draft for every public record
npm run i18n -- source post <id-or-slug>    # current published source fields and their hash
# edit content/i18n/... to match the source, then compare both versions in full
npm run i18n -- stamp post <id-or-slug>     # record the reviewed source hash in the overlay
npm test
```

Kinds are `post`, `profile`, `about` and `collection`. For `profile`, use the id `profile`.
Run `stamp` only after comparing the translation with the revised source, even for small source
edits. Editing only the translation text does not need a new stamp.

For a new article, create `content/i18n/posts/<id>.en.md` with the front matter below, translate
title, summary and body, then `stamp`:

```markdown
---
sourceLocale: zh
sourceHash: "0000000000000000"
status: published
title: "English title"
summary: "English summary"
---
Body in Markdown. Keep {{figure-markers}} and link targets as in the source.
```

Keep every paragraph, number, caveat and anonymization, and keep proper names and publication titles
in their original language. Article prose uses no semicolons. Internal links such as `/about` are
localized automatically. External links, images and `/api` are left unchanged.

To check coverage against an exported public snapshot instead of the database, use
`npm run i18n -- status --snapshot <file>` or `I18N_SNAPSHOT=<file> npm test`. Do not commit
snapshots.

## Routing

- `/` redirects permanently (308) to `/en`. Use `/zh` for a direct Traditional Chinese link.
  The language switch keeps the current route, supported filters and section anchor.
- Old URLs redirect permanently (308) with their query string. `/blog/<slug>` goes to `/zh/blog/<slug>`
  (every pre-bilingual article was Chinese). `/about`, `/blog`, `/projects`, `/projects/<slug>` and
  `/contact` go to `/en/...`.
- Unsupported language prefixes (`/fr/...`) and unknown paths return a complete 404 document
  (`app/global-not-found.tsx`). A missing article or album under a valid language returns 404 with
  the localized not-found page (`app/[lang]/not-found.tsx`). In Next.js 16.4, a runtime `notFound()`
  sends a minimal HTML shell and renders that page from the inline payload during hydration.
- After an admin creates an article (Chinese) or album (English), the editor opens it in that
  source language, since it has no translation yet.

## Deployment notes

- `next.config.js` ships `content/i18n/**` with every route (`outputFileTracingIncludes`), because
  overlays are read at request time for ISR.
- `experimental.globalNotFound` is enabled for the 404 document, which the root layout `app/[lang]`
  cannot provide.
- No database schema changes are involved. If translations are ever edited in the admin panel, the
  overlay fields map one-to-one onto a future `post_translations` table.
