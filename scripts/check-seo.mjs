// Post-build SEO checks on dist/. Run after `npm run build`: `npm run check:seo`.
//
// Fails the build on:
//   - an indexable page with a missing or duplicate <title> or meta description, or a <title> over 70 characters
//   - a canonical that is not https://awesome-aeco.org/... or does not match the page's own path
//   - a sitemap <loc> that is not https, has no page in dist/, or points at a noindex page
//   - an <img> with no alt attribute (use alt="" for decorative images)
// Warns (does not fail) on meta descriptions outside 70-160 characters, and when a tool id that is live on awesome-aeco.org is missing from this
// build: its /tools/<id>/ URL will 404 for anyone who linked to it. Add a redirect page if the
// tool was renamed or moved.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SITE = 'https://awesome-aeco.org';
const DIST = 'dist';
const errors = [];
const warnings = [];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

const decode = (s) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function pagePath(file) {
  const rel = relative(DIST, file).split(sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

const pages = new Map(); // path -> { noindex }
const titles = new Map();
const descriptions = new Map();

for (const file of walk(DIST)) {
  const html = readFileSync(file, 'utf-8');
  const path = pagePath(file);
  const head = html.split('</head>')[0];
  const isRedirect = /http-equiv=["']?refresh/i.test(head);
  const noindex = /<meta[^>]+name=["']?robots["']?[^>]+noindex/i.test(head);
  pages.set(path, { noindex: noindex || isRedirect });

  for (const img of html.match(/<img\b[^>]*>/gi) ?? []) {
    if (!/\salt=/i.test(img)) errors.push(`${path}: <img> without alt: ${img.slice(0, 100)}`);
  }

  if (noindex || isRedirect) continue;

  const titleList = [...head.matchAll(/<title>([\s\S]*?)<\/title>/gi)].map((m) => decode(m[1].trim()));
  const descList = [...head.matchAll(/<meta\s+name="description"\s+content="([^"]*)"/gi)].map((m) => decode(m[1].trim()));
  const canonList = [...head.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"/gi)].map((m) => m[1]);

  if (titleList.length !== 1 || !titleList[0]) errors.push(`${path}: expected one non-empty <title>, found ${titleList.length}`);
  if (titleList[0] && titleList[0].length > 70)
    errors.push(`${path}: <title> is ${titleList[0].length} characters (max 70, Bing flags longer titles): ${titleList[0]}`);
  if (descList.length !== 1 || !descList[0]) errors.push(`${path}: expected one non-empty meta description, found ${descList.length}`);
  if (descList[0] && (descList[0].length < 70 || descList[0].length > 160))
    warnings.push(`${path}: meta description is ${descList[0].length} characters (aim for 70-160)`);
  if (canonList.length !== 1) {
    errors.push(`${path}: expected one canonical link, found ${canonList.length}`);
  } else if (canonList[0] !== `${SITE}${path}`) {
    errors.push(`${path}: canonical is ${canonList[0]}, expected ${SITE}${path}`);
  }

  for (const [value, map] of [[titleList[0], titles], [descList[0], descriptions]]) {
    if (!value) continue;
    if (!map.has(value)) map.set(value, []);
    map.get(value).push(path);
  }
}

for (const [label, map] of [['title', titles], ['description', descriptions]]) {
  for (const [value, paths] of map) {
    if (paths.length > 1) errors.push(`duplicate ${label} on ${paths.length} pages (${paths.slice(0, 5).join(', ')}): "${value.slice(0, 90)}"`);
  }
}

// Sitemap
const sitemapFiles = readdirSync(DIST).filter((f) => /^sitemap-\d+\.xml$/.test(f));
if (sitemapFiles.length === 0) errors.push('no sitemap-N.xml in dist/');
let locCount = 0;
for (const f of sitemapFiles) {
  for (const [, loc] of readFileSync(join(DIST, f), 'utf-8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
    locCount++;
    if (!loc.startsWith(`${SITE}/`)) {
      errors.push(`${f}: <loc> not on ${SITE}: ${loc}`);
      continue;
    }
    const path = new URL(loc).pathname;
    const page = pages.get(path);
    if (!page) errors.push(`${f}: <loc> has no page in dist/: ${loc}`);
    else if (page.noindex) errors.push(`${f}: <loc> points at a noindex or redirect page: ${loc}`);
  }
}

// Tool ids that are live now but missing from this build
try {
  const res = await fetch(`${SITE}/data/catalog.json`, { signal: AbortSignal.timeout(10000) });
  if (res.ok) {
    const live = await res.json();
    const gone = live.entries.map((e) => e.id).filter((id) => !existsSync(join(DIST, 'tools', id, 'index.html')));
    for (const id of gone) warnings.push(`/tools/${id}/ is live on ${SITE} but missing from this build (add a redirect if it was renamed)`);
  } else {
    warnings.push(`could not fetch live catalog (HTTP ${res.status}); skipped the tool-id check`);
  }
} catch (err) {
  warnings.push(`could not fetch live catalog (${err.message}); skipped the tool-id check`);
}

const inCI = process.env.GITHUB_ACTIONS === 'true';
for (const w of warnings) console.log(inCI ? `::warning::${w}` : `warning: ${w}`);
for (const e of errors) console.log(inCI ? `::error::${e}` : `error: ${e}`);
console.log(
  `SEO check: ${pages.size} HTML files, ${titles.size} indexable titles, ${locCount} sitemap URLs, ` +
    `${errors.length} error(s), ${warnings.length} warning(s).`,
);
process.exit(errors.length ? 1 : 0);
