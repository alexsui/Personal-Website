# personal-website Development Guidelines

Auto-generated from all feature plans. Last updated: 2025-11-09

## Active Technologies

- TypeScript (Node.js LTS) + Next.js (App Router), Tailwind CSS, remark/rehype Markdown toolchain, gray-matter (front‑matter), reading-time (estimate) (001-personal-website)
- None (static files in repo). Content read from `/posts` at build time; project data as JSON/markdown in repo. (001-personal-website)

- (001-personal-website)

## Project Structure

```text
backend/
frontend/
tests/
```

## Commands

# Add commands for

## Code Style

: Follow standard conventions

## Recent Changes

- 001-personal-website: Added TypeScript (Node.js LTS) + Next.js (App Router), Tailwind CSS, remark/rehype Markdown toolchain, gray-matter (front‑matter), reading-time (estimate)

- 001-personal-website: Added

<!-- MANUAL ADDITIONS START -->
For public content additions, edits, translations, or publication, read [.agents/skills/bilingual-content/SKILL.md](.agents/skills/bilingual-content/SKILL.md) and follow its bilingual maintenance rules.
<!-- MANUAL ADDITIONS END -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
