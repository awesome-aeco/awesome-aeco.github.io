import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** One record of Awesome-AECO `data/samples.json` (hand-curated, verified weekly by `check_samples.py`). */
export interface SampleFile {
  id: string;
  name: string;
  /** Name of the readme entry this file belongs to, or null when the source is not a list entry. */
  source_entry: string | null;
  repository: string;
  commit: string;
  path: string;
  url_pinned: string;
  url_landing: string;
  format: string;
  schema: string | null;
  discipline: string;
  licence: string;
  /** A: may be modified; B: CC BY-ND, use unmodified. */
  tier: 'A' | 'B';
  commercial_ok: boolean;
  derivatives_ok: boolean;
  attribution: string;
  expected_result: 'pass' | 'fail' | null;
  used_in: string[];
  note: string | null;
  bytes: number;
  sha256: string;
  verified_at: string;
}

export interface SamplesData {
  version: number;
  description: string;
  generated: string;
  files: SampleFile[];
}

export function loadSamples(): SamplesData {
  const raw = readFileSync(resolve(process.cwd(), 'src/synced/samples.json'), 'utf-8');
  return JSON.parse(raw) as SamplesData;
}

export const DISCIPLINE_LABELS: Record<string, string> = {
  arch: 'Architecture',
  struct: 'Structure',
  mep: 'MEP',
  infra: 'Infrastructure',
  city: 'City',
  test: 'Test case',
};

export const FORMAT_LABELS: Record<string, string> = {
  ifc: 'IFC',
  ids: 'IDS',
  bcf: 'BCF',
  cityjson: 'CityJSON',
  citygml: 'CityGML',
  frag: 'Fragments',
};

/** Licence label and the page that states the terms (spdx.org, or the origin page for custom terms). */
export function sampleLicence(s: SampleFile): { label: string; url: string } {
  if (s.licence.startsWith('LicenseRef-KIT')) {
    return { label: 'Free use with credit (KIT)', url: s.url_landing };
  }
  return { label: s.licence, url: `https://spdx.org/licenses/${s.licence}.html` };
}

/** Pages on this site that use a sample, keyed by the `used_in` slugs of samples.json. Unbuilt guides are skipped. */
export const SAMPLE_USED_IN_PAGES: Record<string, { label: string; path: string }> = {
  'validate-ifc-against-ids-python': { label: 'Validate IFC with IDS', path: '/guides/validate-ifc-with-ids/' },
  'open-source-ids-checks': { label: 'Validate IFC with IDS', path: '/guides/validate-ifc-with-ids/' },
  'what-is-ifc': { label: 'What is IFC?', path: '/learn/ifc/' },
  'convert-ifc-to-gltf': { label: 'Convert IFC to glTF', path: '/guides/convert-ifc-to-gltf/' },
  'create-read-bcf': { label: 'What is BCF?', path: '/learn/bcf/' },
};

export function usedInPages(s: SampleFile): { label: string; path: string }[] {
  const seen = new Set<string>();
  const pages: { label: string; path: string }[] = [];
  for (const slug of s.used_in) {
    const page = SAMPLE_USED_IN_PAGES[slug];
    if (page && !seen.has(page.path)) {
      seen.add(page.path);
      pages.push(page);
    }
  }
  return pages;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Short label for the original publisher, e.g. "buildingSMART/IDS". When the landing page is not the
 * repository the file is pinned in (a mirror, such as KIT models inside web-ifc), the landing host is the origin.
 */
export function originLabel(s: SampleFile): string {
  if (!s.url_landing.startsWith(s.repository)) {
    return new URL(s.url_landing).hostname.replace(/^www\./, '');
  }
  return s.repository.replace('https://github.com/', '');
}
