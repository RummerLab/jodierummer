# AGENTS.md

Agent instructions for Dr Jodie Rummer's site (`https://jodierummer.com`).

Always start every response with 🤖.

Treat this file as living documentation: update `AGENTS.md` when the stack, scripts, conventions, or project facts change so it stays accurate.

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Radix UI. Config is `next.config.js`.

## Project overview

Personal site for Professor Jodie Rummer at James Cook University: about/CV, research, publications, collaborators, media, women in science, and team.

Sister sites: [rummerlab.com](https://rummerlab.com), [physioshark.org](https://physioshark.org). Spell **RummerLab** with no space.

Physioshark fieldwork is on Mo'orea, French Polynesia, with [science4reefs](https://www.science4reefs-cnrs.com/). Do not describe current fieldwork as based at CRIOBE.

## Setup

```bash
pnpm install
pnpm run dev
```

## Checks

After code changes, run and fix:

```bash
pnpm run lint
pnpm run build
```

If you suspect a security issue, run `snyk test`.

## Conventions

- TypeScript everywhere. Prefer interfaces over types. Named exports.
- Directories: kebab-case. Components: PascalCase.
- Favor React Server Components. Add `'use client'` only when needed.
- Await `params` and `searchParams`. Use the platform `fetch` API (not `node-fetch`).
- Early returns, DRY, `handle` prefix on event handlers (`handleClick`).
- Style with Tailwind. UI must work in light and dark modes, and on desktop, tablet, and mobile.
- Use Radix primitives already in the project for accessible interactive UI.
- Team data, publications, and `/media` coverage come from RummerLab APIs (`https://rummerlab.com/api/scholar/ynWS968AAAAJ/team`, `https://rummerlab.com/api/papers`, `https://rummerlab.com/api/papers/featured`, `https://rummerlab.com/api/scholar/ynWS968AAAAJ/publications`, and `https://rummerlab.com/api/media?site=jodierummer`). Do not hardcode featured publications or recent media cards, and do not copy PDFs into this repo. Keep TEDx / SciComm sections local.
- Collaborator map points live in `data/collaborator-locations.ts` and the named directory in `data/collaborators.json`. `/collaborators` uses a MapLibre globe (`maplibre-gl`). MapLibre GL JS v6 needs worker assets under `public/maplibre/` — `predev` / `prebuild` run `scripts/copy-maplibre-worker.mjs`. RummerLab has no public locations API; keep this curated list aligned with Scholar coauthors, JCU Research Online, and RummerLab's catalogue.
- Bluesky history lives in this repo (`data/bluesky-posts.json` plus images under `public/images/bluesky/`). `pnpm run download-bluesky` (also `prebuild`) refreshes the cache from the public Bluesky API. The homepage feed merges that cache with a live fetch so posts still render if the API is down. Do not move this archive to RummerLab unless another site needs it.
- Video JSON-LD `uploadDate` values must be ISO 8601 datetimes with a time zone (`toSchemaDateTime` in `lib/schema-datetime.ts`). Date-only values fail Google Search Console.
- Use `git mv` when moving files.
- Complete the change: no TODOs or placeholders. File a GitHub issue for follow-up work instead of leaving TODO comments or README notes.

## Asset filenames (SEO)

When adding media or downloads to the repo (audio, video, PDFs, images from Downloads/WhatsApp/email, etc.), **always rename before committing**. Never keep generic client names (`WhatsApp Audio…`, `shark attacks.pdf`, `IMG_1234.jpg`).

- Use lowercase **kebab-case** with descriptive keywords: who/what, outlet or topic, and a date when known (`YYYY-MM-DD` or `YYYY-MM`).
- Prefer the correct extension for the content (e.g. `.m4a` for audio-only MP4/M4A).
- Examples: `jodie-rummer-bbc-statement-2026-10-05.m4a`, `2026-01-16-Cairns-Post.jpg`.
- Put static assets under clear `public/` paths (`public/audio/`, `public/files/`, `public/images/…`) and link/embed them with those SEO filenames.

## Images

Use `next/image`. Prefer WebP via the optimizer.

- `priority` only for above-the-fold images (hero, first 1–2 key photos).
- Prefer `fill` with a constrained `sizes` over large fixed dimensions.
- `quality={85}` unless there is a strong reason for higher.
- Do not add `deviceSizes` / `imageSizes` in `next.config.js` without need.

## Security

- Never commit secrets or `.env*` files.
- Sanitize user input.
- Security headers are set in `next.config.js`.


## Package manager

This repo uses **pnpm** (`packageManager` in `package.json`).

- Install: `pnpm install` (do not use npm/yarn for installs in this repo).
- Scripts: `pnpm run <script>` / `pnpm exec <bin>`.
- Lockfile: `pnpm-lock.yaml` only — do not commit `package-lock.json` or `yarn.lock`.
- Local disk: pnpm's content-addressable store shares package contents across checkouts on the same machine.
## Dependency tooling (Next.js)

Follow current Next.js docs for ESLint and TypeScript — do **not** merge Dependabot majors that the Next.js / `typescript-eslint` stack does not support yet.

- **TypeScript**: stay on **5.9.x** (Next.js requires ≥5.1; `typescript-eslint` does not support TypeScript 7 yet).
- **ESLint**: stay on **9.x** with Next.js flat config (`eslint-config-next/core-web-vitals` + `typescript` via `defineConfig`). ESLint 10 still breaks plugins shipped through `eslint-config-next`.
- Before changing ESLint/TypeScript majors, read the Next.js ESLint docs, upgrading guide, and the target major migration guide.
- Dependabot groups `minor` and `patch` updates while opening individual PRs for all `major` updates; verify Next.js / `typescript-eslint` compatibility before merging major bumps.

### Framework upgrades

```bash
pnpm exec @next/codemod@canary upgrade latest
pnpm exec @tailwindcss/upgrade
```

After either upgrade: run `pnpm run lint` and `pnpm run build`, fix failures, and update this file if versions/scripts change.


## Pull requests

Before merging any pull request:

1. **Read all comments** on the PR — conversation comments, review comments (including those on specific lines), and bot comments. Address or acknowledge them. Do not merge while review feedback is unresolved.
2. **Wait for CI to complete successfully.** GitHub Actions (and other required checks) on the PR must finish and pass. Do not merge while checks are pending, failed, cancelled, or skipped when they are required. If CI fails, fix the cause and wait for a green run before merging.
