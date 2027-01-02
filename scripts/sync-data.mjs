import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const localSource = process.env.AWESOME_AECO_LOCAL_DIR
  ? resolve(process.env.AWESOME_AECO_LOCAL_DIR)
  : resolve(rootDir, '../Awesome-AECO');

const remoteBase =
  process.env.AWESOME_AECO_RAW_BASE ||
  'https://raw.githubusercontent.com/awesome-aeco/Awesome-AECO/main';

const filesToSync = [
  { src: 'data/catalog.json', dest: ['src/synced/catalog.json', 'public/data/catalog.json'] },
  { src: 'data/movers.md', dest: ['src/synced/movers.md'] },
  { src: 'data/samples.json', dest: ['src/synced/samples.json', 'public/data/samples.json'] },
  { src: 'data/papers.json', dest: ['src/synced/papers.json', 'public/data/papers.json'] },
  { src: 'data/benchmarks.json', dest: ['src/synced/benchmarks.json', 'public/data/benchmarks.json'] },
  { src: 'data/datasets.json', dest: ['src/synced/datasets.json', 'public/data/datasets.json'] },
  { src: 'readme.md', dest: ['src/synced/readme.md'] },
  { src: 'TRADEMARK.md', dest: ['src/synced/TRADEMARK.md'] },
  { src: 'brand/icon.svg', dest: ['public/brand/icon.svg'] },
  { src: 'brand/icon.png', dest: ['public/brand/icon.png'] },
  { src: 'brand/icon-192.png', dest: ['public/brand/icon-192.png'] },
  { src: 'brand/icon-maskable-512.png', dest: ['public/brand/icon-maskable-512.png'] },
  // Browsers and crawlers request these two at the site root without reading any <link>.
  { src: 'brand/favicon.ico', dest: ['public/favicon.ico'] },
  { src: 'brand/apple-touch-icon.png', dest: ['public/apple-touch-icon.png'] },
  { src: 'brand/logo-light.svg', dest: ['public/brand/logo-light.svg'] },
  { src: 'brand/logo-dark.svg', dest: ['public/brand/logo-dark.svg'] },
  { src: 'brand/og-card.svg', dest: ['public/brand/og-card.svg'] },
  { src: 'brand/og-card.png', dest: ['public/brand/og-card.png'] },
  { src: 'brand/linkedin-banner.svg', dest: ['public/brand/linkedin-banner.svg'] },
  { src: 'brand/linkedin-banner.png', dest: ['public/brand/linkedin-banner.png'] },
  { src: 'brand/social-banner.svg', dest: ['public/brand/social-banner.svg'] },
  { src: 'brand/social-banner.png', dest: ['public/brand/social-banner.png'] },
  { src: 'brand/youtube-banner.svg', dest: ['public/brand/youtube-banner.svg'] },
  { src: 'brand/youtube-banner.png', dest: ['public/brand/youtube-banner.png'] },
  { src: 'brand/badges/featured.svg', dest: ['public/brand/badges/featured.svg'] },
  { src: 'brand/badges/verified.svg', dest: ['public/brand/badges/verified.svg'] },
  { src: 'brand/badges/partner.svg', dest: ['public/brand/badges/partner.svg'] },
  { src: 'badges/featured-in-awesome-aeco.svg', dest: ['public/badges/featured-in-awesome-aeco.svg'] },
];

const useLocal = !process.env.CI && existsSync(join(localSource, 'data/catalog.json'));
console.log(
  useLocal
    ? `[sync] Copying Awesome-AECO assets from local sibling: ${localSource}`
    : `[sync] Fetching Awesome-AECO assets from ${remoteBase}`
);

for (const item of filesToSync) {
  let buffer = null;
  const localPath = join(localSource, item.src);

  if (useLocal && existsSync(localPath)) {
    for (const relDest of item.dest) {
      const fullDest = join(rootDir, relDest);
      mkdirSync(dirname(fullDest), { recursive: true });
      copyFileSync(localPath, fullDest);
    }
    continue;
  }

  const url = `${remoteBase}/${item.src}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  buffer = Buffer.from(await res.arrayBuffer());

  for (const relDest of item.dest) {
    const fullDest = join(rootDir, relDest);
    mkdirSync(dirname(fullDest), { recursive: true });
    writeFileSync(fullDest, buffer);
  }
}

console.log(`[sync] Synced ${filesToSync.length} source files.`);

// Weekly star snapshots (data/weekly/*.json) power the Movers archive and RSS feed.
// The list of weeks comes from data/weekly/index.json; a missing index means no archive yet.
const weeklyDest = join(rootDir, 'src/synced/weekly');
mkdirSync(weeklyDest, { recursive: true });

async function readSource(relPath) {
  const localPath = join(localSource, relPath);
  if (useLocal) return existsSync(localPath) ? readFileSync(localPath) : null;
  const res = await fetch(`${remoteBase}/${relPath}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to fetch ${relPath}: ${res.status} ${res.statusText}`);
  return Buffer.from(await res.arrayBuffer());
}

const weeklyIndex = await readSource('data/weekly/index.json');
const weeks = weeklyIndex ? JSON.parse(weeklyIndex.toString('utf-8')).weeks ?? [] : [];
for (const week of weeks) {
  if (!/^\d{4}-W\d{2}$/.test(week)) throw new Error(`Unexpected week id in data/weekly/index.json: ${week}`);
  const buf = await readSource(`data/weekly/${week}.json`);
  if (!buf) throw new Error(`data/weekly/index.json lists ${week} but data/weekly/${week}.json is missing`);
  writeFileSync(join(weeklyDest, `${week}.json`), buf);
}
writeFileSync(join(weeklyDest, 'index.json'), JSON.stringify({ schema_version: 1, weeks }, null, 2) + '\n');
console.log(`[sync] Synced ${weeks.length} weekly snapshot(s).`);

// Plugin & Agent Skills manifest from awesome-aeco/awesome-aeco-skills.
const skillsLocal = resolve(rootDir, '../awesome-aeco-skills/skills.json');
const skillsRemote =
  process.env.AWESOME_AECO_SKILLS_URL ||
  'https://raw.githubusercontent.com/awesome-aeco/awesome-aeco-skills/main/skills.json';
let skillsBuf = null;
if (!process.env.CI && existsSync(skillsLocal)) {
  skillsBuf = readFileSync(skillsLocal);
  console.log(`[sync] Copied skills.json from local sibling: ${skillsLocal}`);
} else {
  const res = await fetch(skillsRemote);
  if (res.ok) {
    skillsBuf = Buffer.from(await res.arrayBuffer());
    console.log(`[sync] Fetched skills.json from ${skillsRemote}`);
  } else {
    console.warn(`[sync] Warning: failed to fetch skills.json (${res.status}); writing empty fallback.`);
    skillsBuf = Buffer.from(
      JSON.stringify({ schema_version: '1.0', generated_at: '', marketplace: 'awesome-aeco-skills', repository: 'https://github.com/awesome-aeco/awesome-aeco-skills', plugins: [], skills: [] }, null, 2) + '\n'
    );
  }
}
for (const relDest of ['src/synced/skills.json', 'public/data/skills.json']) {
  const fullDest = join(rootDir, relDest);
  mkdirSync(dirname(fullDest), { recursive: true });
  writeFileSync(fullDest, skillsBuf);
}

// Verified MIT lab demos (tracked in src/data/demos.json; refreshed from local sibling awesome-aeco-lab when present).
const demosLocal = resolve(rootDir, '../awesome-aeco-lab/results/demos.json');
const demosTracked = join(rootDir, 'src/data/demos.json');
if (!process.env.CI && existsSync(demosLocal)) {
  const demosBuf = readFileSync(demosLocal);
  mkdirSync(dirname(demosTracked), { recursive: true });
  writeFileSync(demosTracked, demosBuf);
  console.log(`[sync] Refreshed src/data/demos.json from local sibling: ${demosLocal}`);
}
if (existsSync(demosTracked)) {
  const publicDemos = join(rootDir, 'public/data/demos.json');
  mkdirSync(dirname(publicDemos), { recursive: true });
  copyFileSync(demosTracked, publicDemos);
}
