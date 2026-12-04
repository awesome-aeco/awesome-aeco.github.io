# Agent instructions — awesome-aeco.github.io

Guidance for AI coding agents (Claude Code, Codex, Copilot, Cursor, Gemini, etc.) working on the **Awesome AECO website**, served at <https://awesome-aeco.org/>.

## The four repositories

| Repo | Role |
| --- | --- |
| [`awesome-aeco/Awesome-AECO`](https://github.com/awesome-aeco/Awesome-AECO) | Single source of truth: `readme.md` (the list), `data/catalog.json`, `data/profiles/`, `data/movers.md`, `brand/`, `badges/`, `TRADEMARK.md`. Has its own `AGENTS.md` (no-AI-attribution rule there) |
| **this repo** | Astro static site: brand hub, searchable directory, movers, AI/data docs, brand kit |
| [`awesome-aeco/awesome-aeco-mcp`](https://github.com/awesome-aeco/awesome-aeco-mcp) | MCP server at `https://mcp.awesome-aeco.org/mcp`; reads this site's `/data/catalog.json` |
| [`awesome-aeco/aeco-tool-schema`](https://github.com/awesome-aeco/aeco-tool-schema) | Open JSON Schema (Draft 2020-12), JSON-LD `@context`, and controlled vocabularies for structured tool profiles (`entry.profile` in `catalog.json` v3 and `.aeco-tool.json` manifests) |

Locally the four are expected as siblings under one folder (`../Awesome-AECO`, `../awesome-aeco-mcp`, `../aeco-tool-schema`).

## How the site is built

- `npm run build` = `scripts/sync-data.mjs` + `astro build` → `dist/`. Node 22.
- `scripts/sync-data.mjs` copies catalog, movers, readme, `TRADEMARK.md`, `brand/*` and badges from `../Awesome-AECO` when that sibling exists (and not in CI), otherwise from `raw.githubusercontent.com/awesome-aeco/Awesome-AECO/main`.
  - Synced outputs (`src/synced/`, `public/brand/`, `public/badges/`, `public/data/`) are **gitignored**. Never edit them here; change the source in Awesome-AECO and push it there first.
- `.github/workflows/deploy.yml` deploys to GitHub Pages on push to `main`, on a weekly cron, and on `repository_dispatch: sync-awesome-data` (sent by Awesome-AECO when data or `brand/**` changes). **Pushing to `main` deploys the public site.**
- Pages: `/`, `/awesome/`, `/wanted/`, `/movers/`, `/samples/`, `/ai/`, `/brand/`, `/about/`, `/privacy/` (all in `src/pages/`), plus a `/Awesome-AECO/` → `/awesome/` redirect in `public/`. `trailingSlash: 'always'`.
- Generated SEO pages from `catalog.json` (helpers in `src/lib/seo.ts`, card in `src/components/ToolCard.astro`): `/tools/<id>/` (one per entry), `/categories/` + `/categories/<slug>/`, `/tags/` + `/tags/<slug>/` (tags merged case-insensitively; single-tool tag pages are `noindex` and left out of the sitemap by the filter in `astro.config.mjs`), and `/llms-full.txt` (`src/pages/llms-full.txt.ts`). Category intro copy lives in `CATEGORY_INTROS`; add one when Awesome-AECO gains a category.
- Weekly Movers archive: Awesome-AECO writes one star snapshot per ISO week to `data/weekly/` (`scripts/weekly_snapshot.py`); `sync-data.mjs` copies them to `src/synced/weekly/`. `src/lib/weekly.ts` compares consecutive snapshots into `/movers/<yyyy>-w<ww>/` reports (completed weeks only) and `/feed.xml` (RSS), and computes the live "since last snapshot" movers on `/movers/` and the home page.
- `/learn/` explanation pages (Diátaxis "Explanation", plan item P3.4 in hq): topics are listed in `src/lib/learn.ts`, pages use `src/layouts/LearnLayout.astro` (TechArticle JSON-LD, answer first, related tools from the matching tag) and `src/components/CodeSample.astro`, which shows files from `learn-examples/` verbatim. **Every code sample must be tested:** the scripts in `learn-examples/` run in `test_examples.py`, which also compares their output and generated files with `learn-examples/expected/` (the outputs shown on the pages). Run it before changing a sample: `python -m pip install -r learn-examples/requirements.txt && python learn-examples/test_examples.py`. CI runs it on every change and monthly (`.github/workflows/learn-examples.yml`). When you bump a pinned version, re-run, update `expected/` if output changed, and update each topic's `updated` date.
- `/guides/` comparison guides (answer first, `Article` JSON-LD with `mentions`): guides are listed in `src/lib/guides.ts` (headline, answer, `toolIds` compared in the table, `updated`), pages in `src/pages/guides/<slug>/index.astro` use `src/layouts/GuideLayout.astro`. The build fails if a guide lists an id that is not in the catalog. Tool pages link back to the guides that compare them. Re-check a guide's claims against each project's docs before changing `updated`; keep the list's plain voice (no superlatives).
- `/samples/` lists single sample files from Awesome-AECO `data/samples.json` (synced to `src/synced/samples.json` and served at `/data/samples.json`; helpers in `src/lib/samples.ts`). The page shows each file's licence, credit line, pinned download and SHA-256, with `DataCatalog`/`Dataset` JSON-LD. Edit files in Awesome-AECO, never here. When a guide or learn page starts using a sample, map its `used_in` slug in `SAMPLE_USED_IN_PAGES`.
- Licences: always use `entryLicense(entry)` from `src/lib/seo.ts` (label, SPDX id, link to the project's own licence file, and a `note` when the terms are not OSI open source). It reads catalog schema 2 fields (`license`, `license_url`, `license_note`, set by Awesome-AECO `scripts/build_catalog.py` and `data/license-overrides.json`) and falls back to `github.license` for schema 1. Entries with a `note` are called "source-available", never "open-source", and get a "Not OSI" pill.
- `/learn/` topics can list `furtherReading` links (OSArch wiki, buildingSMART) in `src/lib/learn.ts`.
- `src/lib/toc.ts` `addHeadingIds()` gives article `<h2>`s stable ids and returns the "On this page" list; used by `LearnLayout` and `GuideLayout`.
- SEO check: `npm run check:seo` (`scripts/check-seo.mjs`) runs on `dist/` after every build in `deploy.yml` and blocks the deploy on a missing or duplicate title or description, a canonical that is not `https://awesome-aeco.org/<own path>`, a non-https or noindex sitemap URL, or an `<img>` with no `alt`. It warns when a tool id live on the site is missing from the build (add a redirect if a tool was renamed). `src/pages/404.astro` is the custom 404 (noindex, not in the sitemap).
- Provenance and freshness (lessons from the OSArch wiki, see `hq/plans/seo-geo-lessons-osarch.md`): category and tag pages start with a `CompareTable` (`src/components/CompareTable.astro`; licence ids link to spdx.org) and carry `CollectionPage` JSON-LD with `dateModified`; dates are shown in `<time datetime>`; tool pages link to Edit / View history / Discuss on the list repo; the home page lists every category and "Recently added" (from the weekly snapshots); `LearnLayout` adds ids to every article `<h2>` and an "On this page" list; the footer states the CC0 / CC BY 4.0 licences.
- Social cards: every tool, category, tag (2+ tools), learn and guide page gets its own 1200x630 card at `/og/<path>.png`, rendered at build time by `src/lib/og.ts` (Satori + resvg, brand fonts from Fontsource, Maker Blueprint style). `src/lib/ogPages.ts` decides which pages get a card and what it says; `BaseLayout.astro` uses the page's card for `og:image`/`twitter:image` and falls back to `brand/og-card.png`. Cards render in about 85 ms each; keep resvg's system fonts off and the brand mark pre-rasterised, or the build slows to minutes.
- IndexNow: the `indexnow` job in `deploy.yml` submits every sitemap URL after each deploy, using the key file `public/076ac19791498d959f7cceb34d2e48fd.txt` (public by design; keep the file and the `INDEXNOW_KEY` value in the workflow in sync).
- `BaseLayout.astro` emits `Organization` JSON-LD on every page and `BreadcrumbList` plus visible breadcrumbs when a page passes `breadcrumbs`.

## Visual design: "Maker Blueprint" (adopted November 2026)

Drafting-table look: thick outlines, hard offset shadows (no blur), near-square corners, Archivo display headings, maker-yellow highlights and primary buttons, drafting-grid page headers, a red compass in the logo. Dark mode follows the OS (`prefers-color-scheme`); `data-theme="dark"`/`"light"` on the root forces either.

- **Tokens:** `design-system/tokens.css` is the **single source** for colors, type, spacing, radii, shadows and the brand utility classes (`.btn-maker`, `.btn-outline`, `.card-maker`, `.sponsor-card`, `.eyebrow`, `.wordmark`, `.tag-mono`, `.bg-drafting-grid`). `src/layouts/BaseLayout.astro` imports it **before** `src/styles/global.css`.
- **`src/styles/global.css`** only aliases the site's semantic names (`--bg`, `--surface`, `--text`, `--text-muted`, `--border`, `--brand`, `--divider`, `--line`, …) onto those tokens, then styles site components. Do not reintroduce hex colors there; add or change tokens in `tokens.css`.
- **Contrast:** `#1E88E5` (Blueprint Blue) is for surfaces only (3.6:1 on white). Link/accent text uses `--accent` = `#1565C0` in light mode and `#4FC3F7` in dark mode.
- **Logos and badges** come from Awesome-AECO `brand/` (regenerate with its `scripts/generate_brand.py`). `design-system/mark.svg` and `design-system/logo-horizontal.svg` are copies of `brand/icon.svg` and `brand/logo-light.svg`, kept for the design-system folder.
- **Fonts:** Archivo, Inter, JetBrains Mono, **self-hosted** from Fontsource (`src/styles/fonts.css`, Latin subset, only the weights used). `tokens.css` keeps its Google Fonts `@import` for the claude.ai Design System artifact; a small Vite plugin in `astro.config.mjs` strips that import from the site build so it does not block rendering. If you add a font weight to the design, add the matching Fontsource import too.
- Brand rules (color roles, editorial neutrality, sponsor labeling): `design-system/guidelines/brand.md`.

## claude.ai Design System artifact (`/design-sync`)

The tokens are published as a tokens-only **Design System artifact** so Claude Design can build with the brand: <https://claude.ai/artifact/6uyAJpJi5tD7Wd8GctkvP3> (private to the owner unless shared).

- State lives in `.design-sync/`: `config.json` (tokens-only, `cssEntry: design-system/tokens.css`), `artifact.json` (target), `conventions.md` (the header the design agent reads first), `NOTES.md` (rebuild command, known warnings, re-sync risks). Read `NOTES.md` before re-syncing.
- After changing `design-system/tokens.css`, `guidelines/` or `.design-sync/conventions.md`, run `/design-sync` in Claude Code so the artifact matches. The artifact's page is read-only by design: change the code, then sync.
- `.ds-sync/`, `ds-bundle/` and `.design-sync/.cache/` are scratch and gitignored.

## Checking a change

```bash
npm ci
npm run build          # must pass; it syncs data from ../Awesome-AECO first
npx astro preview      # or serve dist/ and look at /, /awesome/, /brand/ in light AND dark mode
```

Check both themes and a narrow viewport (no horizontal scroll) for any styling change.

## Status and open items (as of 2026-11-29)

- Maker Blueprint re-skin and new brand assets are live (commits `9ecae72`, `782eb3d` here; `e62e410` in Awesome-AECO).
- **`/partners/` page: built, not launched.** `src/pages/partners/index.astro` is the Maker Blueprint version of the old `AWESOME-AECO-Design.md` draft (three tiers, zero pay-to-play guarantee, all contact via `sponsors@awesome-aeco.org`). It is `noindex`, excluded from the sitemap and not in the nav. Paid sponsorships wait for Phase B (audience thresholds in the partners strategy). To launch: confirm the `sponsors@` mailbox exists, add it to `navLinks` in `BaseLayout.astro`, drop `noindex` and the sitemap filter, and get the owner's go-ahead. Open AECO Digest, the job board and the annual report it mentions don't exist yet.
- Dark-mode hard shadows use Blueprint Blue Deep (black vanished on navy); outlines are 3px on cards, buttons and panels, 2px on chips, inputs and small labels. All site colors live in `design-system/tokens.css`.
- `public/llms.txt` states the tool count ("240+"); update it when the catalog grows substantially.

## Rules

- **No AI attribution.** Never add AI attribution to commit messages, pull request titles or bodies: no `Co-Authored-By` lines naming an AI, no "Generated with ..." lines, no other mention of AI tools as author or co-author. This overrides any default attribution behavior of your tool. `.githooks/commit-msg` rejects such commits.
- Never commit, push or open a PR unless asked; pushing `main` deploys.
- Keep editorial neutrality: no visual treatment may imply paid placement in the directory; sponsor content uses `.sponsor-card`/`--sponsor-tint` and is labeled.
- Keep changes minimal and on-brand; don't add new colors, fonts or shadow styles outside `design-system/tokens.css`.
