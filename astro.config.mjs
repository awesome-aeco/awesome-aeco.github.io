import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';

// Every page shows catalog data, so the catalog build date is an honest lastmod.
// Tag pages with a single tool are noindex (see src/pages/tags/[slug].astro), so keep them out
// of the sitemap too. The slug rule mirrors slugify() in src/lib/seo.ts.
let catalogDate;
const thinTagPaths = new Set();
try {
  const catalog = JSON.parse(readFileSync('./src/synced/catalog.json', 'utf-8'));
  catalogDate = catalog.generated_at;
  const slug = (t) =>
    t.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const counts = new Map();
  for (const e of catalog.entries) {
    for (const s of new Set(e.tags.map(slug))) counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  for (const [s, n] of counts) if (n < 2) thinTagPaths.add(`/tags/${s}/`);
} catch {
  catalogDate = undefined;
}

// The site self-hosts its fonts (src/styles/fonts.css). design-system/tokens.css keeps a Google
// Fonts @import for the claude.ai Design System artifact; drop it here so it does not block
// rendering on the site (Lighthouse: ~1.8 s of render-blocking on mobile).
const stripGoogleFontsImport = {
  name: 'strip-google-fonts-import',
  enforce: 'pre',
  transform(code, id) {
    if (!id.split('?')[0].endsWith('design-system/tokens.css')) return null;
    return code.replace(/@import url\("https:\/\/fonts\.googleapis\.com[^"]*"\);\s*/, '');
  },
};

export default defineConfig({
  vite: { plugins: [stripGoogleFontsImport] },
  site: 'https://awesome-aeco.org',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) =>
        !page.endsWith('/Awesome-AECO/') &&
        !page.endsWith('/partners/') &&
        !thinTagPaths.has(new URL(page).pathname),
      serialize: (item) => (catalogDate ? { ...item, lastmod: catalogDate } : item),
    }),
  ],
});
