import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Diátaxis "Explanation" pages under /learn/. Add a topic here and a page in src/pages/learn/. */
export interface LearnTopic {
  slug: string;
  short: string; // "IFC"
  name: string; // "Industry Foundation Classes"
  summary: string; // the direct answer, also used on the index and tag pages
  tagSlug: string; // matching /tags/<slug>/ page
  updated: string; // last content review, YYYY-MM-DD
  /** Deeper, independent references (checked to resolve on the date in `updated`). */
  furtherReading?: { title: string; url: string; publisher: string }[];
}

export const LEARN_TOPICS: LearnTopic[] = [
  {
    slug: 'ifc',
    short: 'IFC',
    name: 'Industry Foundation Classes',
    summary:
      'IFC is the open, vendor-neutral data schema and file format for exchanging building and infrastructure models between software. It is maintained by buildingSMART International and published as ISO 16739-1.',
    tagSlug: 'ifc',
    updated: '2026-11-30',
    furtherReading: [
      { title: 'IFC - Industry Foundation Classes', url: 'https://wiki.osarch.org/ifc-industry-foundation-classes/', publisher: 'OSArch wiki' },
      { title: 'IFC concepts', url: 'https://wiki.osarch.org/ifc-industry-foundation-classes-ifc-concepts/', publisher: 'OSArch wiki' },
      { title: 'IFC spatial tree', url: 'https://wiki.osarch.org/ifc-industry-foundation-classes-ifc-spatial-tree/', publisher: 'OSArch wiki' },
    ],
  },
  {
    slug: 'ids',
    short: 'IDS',
    name: 'Information Delivery Specification',
    summary:
      'IDS is a buildingSMART standard for writing information requirements as a machine-readable XML file, so software can check automatically whether an IFC model contains the data that was asked for.',
    tagSlug: 'ids',
    updated: '2026-11-30',
    furtherReading: [
      { title: 'IDS - Information Delivery Specification', url: 'https://wiki.osarch.org/ids-information-delivery-specification/', publisher: 'OSArch wiki' },
      { title: 'IDS standard: schema, documentation and test cases', url: 'https://github.com/buildingSMART/IDS', publisher: 'buildingSMART' },
    ],
  },
  {
    slug: 'bcf',
    short: 'BCF',
    name: 'BIM Collaboration Format',
    summary:
      'BCF is an open buildingSMART format for exchanging issues about a BIM model between different software: a title, comments, a camera viewpoint, a snapshot and the IFC GlobalIds of the elements concerned, without sending the model itself.',
    tagSlug: 'bcf',
    updated: '2026-11-30',
    furtherReading: [
      { title: 'BCF - BIM Collaboration Format', url: 'https://wiki.osarch.org/bcf-bim-collaboration-format/', publisher: 'OSArch wiki' },
    ],
  },
];

export const learnPath = (slug: string) => `/learn/${slug}/`;
export const learnTopicForTag = (tagSlug: string) => LEARN_TOPICS.find((t) => t.tagSlug === tagSlug);

const examplesDir = resolve(process.cwd(), 'learn-examples');
export const EXAMPLES_REPO_URL =
  'https://github.com/awesome-aeco/awesome-aeco.github.io/tree/main/learn-examples';

export function readExample(file: string): string {
  return readFileSync(resolve(examplesDir, file), 'utf-8').replace(/\s+$/, '');
}

/** Pinned package versions the examples are tested against, from learn-examples/requirements.txt. */
export function testedVersions(): string {
  return readExample('requirements.txt')
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('#'))
    .map((l) => l.replace('==', ' '))
    .join(', ');
}
