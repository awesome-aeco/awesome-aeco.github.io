# design-sync notes — Awesome AECO

## What this repo is
- Astro static site, **not** a component library. The design system is **tokens-only**: `design-system/tokens.css` (Maker Blueprint tokens + utility classes) and `design-system/guidelines/brand.md`.
- `design-system/index.js` is a deliberately empty entry so the converter has something to bundle (`[ZERO_MATCH]` → tokens-only is expected, not an error).
- `design-system/mark.svg` and `logo-horizontal.svg` are SVG redraws of the Gemini concept images; they are NOT synced to the artifact yet (no asset upload in the sync pipeline).
- `public/brand/` is gitignored (synced from elsewhere) — that's why brand source lives in `design-system/`.

## How to rebuild
- The repo has no react / @types/react; the converter deps (incl. react@18) live in `.ds-sync/node_modules`, so pass that as `--node-modules`:
  `node .ds-sync/resync.mjs --config .design-sync/config.json --node-modules ./.ds-sync/node_modules --entry ./design-system/index.js --out ./ds-bundle --no-render-check [--remote .design-sync/.cache/remote-sync.json]`
- `[DTS_REACT]` warning from package-build is irrelevant (0 components).
- Render check skipped with user OK (no components → no preview cards; Playwright not installed).

## Known warns
- `[FONT_REMOTE]` Archivo / Inter / JetBrains Mono — served by the Google Fonts `@import` in tokens.css (allowed on the artifact page). "Arial Black" is only a local fallback.
- `[RENDER_SKIPPED]` — expected, see above.

## Re-sync risks
- The live site (`src/styles/global.css`) still uses the OLD navy/cyan palette; the artifact reflects the new Maker Blueprint tokens in `design-system/tokens.css`. If the site is migrated, point `cssEntry` at whatever file becomes canonical so the two don't drift.
- Guideline path in the artifact is `guidelines/design-system/guidelines/brand.md` (mirrors repo path); the conventions header refers to it via `guidelines/index.md`.
- Fonts depend on fonts.googleapis.com at runtime.
