# Portfolio release checks

## Published writing

The homepage and the experience section link to the same two published articles.
The homepage, experience page, blog index and article use the same localized title.
Only the homepage lead is tailored for each featured article.
A draft or stale translation is excluded. A change to the
source disables curated copy, extra section headings and artwork for that article
until the version in `lib/portfolio.ts` has been reviewed.

The bilingual passages in `lib/article-emphasis.ts` select existing prose by
source revision and exact text. Keep these sparse. Use a short bold phrase for
evidence, a marker for a key observation, and one standalone reflection at the
end. A final sign-off or paper link can follow it. Recheck both languages when
either version changes. Missing or ambiguous matches are left unstyled.

For an editorial revision, compare the source and the translation, including the
diagram labels and the distinction between illustrative data and measured results.
The share cards read titles from the Chinese post files and English translations.
Keep the Chinese post files in sync with the published source and check the line breaks.
To regenerate the six static preview images, point `SOCIAL_FONT_DIR` to a folder
containing Lora-Regular.ttf and NotoSansTC-Medium.ttf and run
`node scripts/generate-social.mjs`. Normal builds use the committed PNGs.
After deployment, check both homepage and article URLs with LinkedIn Post Inspector.

Photo descriptions live in `lib/i18n/photo-alt.ts`, keyed by photo ID. Add both
languages for new photos. Until then, the album name and position distinguish them.
New uploads are rotated and re-encoded without metadata. Existing images are unchanged.

## Enabling admin protections

1. In a test environment first, apply `supabase/migrations/20261219000000_admin_login_limits.sql`.
   The application calls the function with the server-only service role. The browser
   has no access to the counter table or the function. Ensure the reverse proxy
   overwrites client IP headers. Verify `NEXTAUTH_SECRET` is set and identical on
   every instance.
2. Set `ADMIN_SHARED_LIMITS=true` to enable shared limits. The server allows five
   submissions per IP and twenty per administrator per 15-minute window, including
   successful submissions. Expired rows are removed on the next call.
   Without this setting or MFA, the limits apply to each server instance separately.
3. Provision a unique random Base32 secret of at least 20 random bytes using a
   trusted password manager. Enroll it in the administrator's authenticator app
   (TOTP, SHA-1, 6 digits, 30 seconds). Keep a recovery copy in a separate secure
   vault. Set `ADMIN_TOTP_SECRET` through the server secret manager and
   `ADMIN_REQUIRE_MFA=true` at build and runtime, then redeploy. Never use
   a public variable for a secret. Enrolling or rotating the secret invalidates
   existing sessions. MFA always requires the shared store. Missing required
   secrets or an unavailable counter function block sign-in.
4. In the isolated environment, verify login, a repeated code, cooldown and
   recovery. If a device is lost, use the hosting provider's separate recovery
   access to enroll a new secret, rotate `NEXTAUTH_SECRET`, redeploy, and verify
   the new login. Avoid disabling MFA as a recovery path.
5. After an approved deployment check headers, images, login and uploads on the
   deployed host. The stricter script and resource policy is report-only.
   The enforced policy limits framing, object embeds, base URLs and form posts.
   No external CSP collector is configured.

Run `npm run typecheck`, `npm test` and `npm run build` with a configured public
data source. Set `I18N_SNAPSHOT` to a public export to include tests
requiring a content snapshot.
