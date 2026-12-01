import type { CatalogData, CatalogEntry } from './data';

export const SITE_URL = 'https://awesome-aeco.org';
export const ORG_ID = `${SITE_URL}/#organization`;
export const MAINTAINER_ID = 'https://www.wikidata.org/wiki/Q132189472';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const toolPath = (entry: CatalogEntry) => `/tools/${entry.id}/`;
export const categoryPath = (category: string) => `/categories/${slugify(category)}/`;
export const tagPath = (tag: string) => `/tags/${slugify(tag)}/`;

/** Short, factual intros so each category page has unique, quotable copy. */
export const CATEGORY_INTROS: Record<string, string> = {
  'BIM (Building Information Modeling)':
    'Open-source libraries, viewers, servers and validators for Building Information Modeling, most of them built around the buildingSMART IFC open standard.',
  'CAD (Computer-Aided Design)':
    'Free and open-source CAD applications, geometry kernels and DWG/DXF libraries for 2D drafting and 3D modeling in architecture and engineering.',
  'Revit Plugins & Extensions':
    'Open-source add-ins, scripting tools and API samples that extend Autodesk Revit for automation, data exchange and quality checking.',
  'Simulation & Analysis':
    'Open-source structural, finite element, CFD, daylight and building-physics solvers used to analyse buildings and infrastructure.',
  'Energy & Sustainability':
    'Open-source building energy modeling engines, carbon and life-cycle assessment tools, and sustainability analysis libraries.',
  'Parametric & Computational Design':
    'Open-source plugins and libraries for parametric and computational design, including Grasshopper, Rhino, Blender and code-first geometry tools.',
  'IoT & Smart Buildings':
    'Open-source platforms, ontologies and protocol libraries for building automation, sensors and smart-building data.',
  'Facility & Asset Management':
    'Open-source CAFM, CMMS and asset-management systems for operating and maintaining buildings after handover.',
  'Generative Design':
    'Open-source tools that generate and optimise building layouts, massing and floor plans from rules, constraints or machine learning.',
  'Construction Automation & Robotics':
    'Open-source software for construction robotics, digital fabrication, site automation and reality capture.',
  'AI & Automation for AECO':
    'Open-source AI agents, MCP servers, LLM integrations and machine-learning models built for architecture, engineering and construction workflows.',
  'Digital Twins':
    'Open-source platforms and frameworks for building and infrastructure digital twins that link models with live operational data.',
  'GIS & Mapping':
    'Open-source GIS, 3D city modeling (CityGML, CityJSON), point-cloud and mapping tools used for site analysis and infrastructure.',
  'Project Management & Scheduling':
    'Open-source project management, scheduling (Primavera P6, MS Project, Gantt, CPM), CDE, document control and collaboration tools for construction projects.',
  'Project Management':
    'Open-source project management, scheduling, document control and collaboration tools for construction projects.',
  'Cost Estimation & Quantity Takeoff':
    'Open-source cost estimation, bill of quantities (BOQ) and quantity takeoff tools for construction projects.',
  'Sample Models & Datasets':
    'Openly licensed IFC sample models, openBIM test files, 3D city models and machine-learning datasets for learning, software testing and research.',
};

export interface TagGroup {
  slug: string;
  label: string;
  entries: CatalogEntry[];
}

/** Groups tags case-insensitively (e.g. "Revit" and "revit" share one page). */
export function groupTags(catalog: CatalogData): TagGroup[] {
  const groups = new Map<string, { labels: Map<string, number>; entries: CatalogEntry[] }>();
  for (const entry of catalog.entries) {
    const seen = new Set<string>();
    for (const tag of entry.tags) {
      const slug = slugify(tag);
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      const g = groups.get(slug) ?? { labels: new Map(), entries: [] };
      g.labels.set(tag, (g.labels.get(tag) ?? 0) + 1);
      g.entries.push(entry);
      groups.set(slug, g);
    }
  }
  return Array.from(groups.entries())
    .map(([slug, g]) => ({
      slug,
      label: Array.from(g.labels.entries()).sort((a, b) => b[1] - a[1])[0][0],
      entries: g.entries,
    }))
    .sort((a, b) => b.entries.length - a.entries.length || a.label.localeCompare(b.label));
}

export function byStars(a: CatalogEntry, b: CatalogEntry): number {
  return (b.github?.stars ?? -1) - (a.github?.stars ?? -1);
}

export function softwareSchema(entry: CatalogEntry, withContext = true): Record<string, unknown> {
  const gh = entry.github;
  const lic = entryLicense(entry);
  const sameAs = [entry.github_url, entry.website, gh?.homepage].filter(
    (v, i, arr): v is string => Boolean(v) && arr.indexOf(v) === i
  );
  return {
    ...(withContext ? { '@context': 'https://schema.org' } : {}),
    '@type': 'SoftwareApplication',
    '@id': `${SITE_URL}${toolPath(entry)}#software`,
    name: entry.name,
    description: entry.description,
    url: `${SITE_URL}${toolPath(entry)}`,
    applicationCategory: entry.category,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    ...(entry.github_url ? { codeRepository: entry.github_url } : {}),
    ...(gh?.language ? { programmingLanguage: gh.language } : {}),
    ...(lic?.url ? { license: lic.url } : {}),
    ...(lic?.note ? {} : { isAccessibleForFree: true }),
    ...(gh?.pushed_at ? { dateModified: gh.pushed_at } : {}),
    ...(entry.tags.length ? { keywords: entry.tags.join(', ') } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function itemListSchema(
  name: string,
  path: string,
  entries: CatalogEntry[],
  description?: string
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    ...(description ? { description } : {}),
    url: `${SITE_URL}${path}`,
    numberOfItems: entries.length,
    itemListElement: entries.map((entry, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${SITE_URL}${toolPath(entry)}`,
      name: entry.name,
    })),
  };
}

/** One quotable sentence that states the facts about a tool. */
export function toolSummary(entry: CatalogEntry): string {
  const gh = entry.github;
  const parts: string[] = [];
  const lic = entryLicense(entry);
  const license = lic?.label ?? null;
  const status = sourceStatus(entry);
  const kind = status ? (entry.github_repo ? 'an unlicensed' : 'a closed-source') : lic?.note ? (entry.github_repo ? 'a source-available' : 'a closed-source') : 'an open-source';
  let s = `${entry.name} is ${kind} ${entry.category.replace(/\s*\([^)]*\)/, '')} tool`;
  if (gh?.language) s += ` written mainly in ${gh.language}`;
  if (license) s += `, licensed under ${license}`;
  parts.push(`${s}.`);
  if (gh?.stars != null) {
    const pushed = gh.pushed_at ? `, with the last commit on ${gh.pushed_at.slice(0, 10)}` : '';
    parts.push(
      `Its GitHub repository has ${new Intl.NumberFormat('en-US').format(gh.stars)} stars${pushed}${
        gh.archived ? ' and is archived (no longer maintained)' : ''
      }.`
    );
  }
  return parts.join(' ');
}

export interface EntryLicense {
  /** Label to show, e.g. "MIT" or "Non-commercial (UC Regents)". */
  label: string;
  /** SPDX id when the terms match one exactly. */
  spdx: string | null;
  /** Link: the project's own licence file, else the SPDX page. */
  url: string | null;
  /** Warning when the terms are not OSI open source or are mixed. */
  note: string | null;
}

/** Licence for an entry: catalog schema 2 fields first, then the older github.license field. */
export function entryLicense(entry: CatalogEntry): EntryLicense | null {
  const ghLic = entry.github?.license && entry.github.license !== 'NOASSERTION' ? entry.github.license : null;
  const label = entry.license ?? ghLic;
  if (!label) return null;
  const spdx = entry.license !== undefined ? entry.license_spdx ?? null : ghLic;
  return {
    label,
    spdx,
    url: entry.license_url ?? licenseUrl(spdx),
    note: entry.license_note ?? null,
  };
}

export interface SourceStatus {
  label: string;
  note: string;
}

/**
 * For entries with no known licence (catalog schema 2 only): say plainly why, instead of a dash.
 * Returns null when a licence is known, or when the catalog is schema 1 and we cannot tell.
 */
export function sourceStatus(entry: CatalogEntry): SourceStatus | null {
  if (entryLicense(entry) || entry.license === undefined) return null;
  return entry.github_repo
    ? {
        label: 'No licence file',
        note: 'The repository has no licence file, so it grants no reuse rights by default. Ask the maintainers before reusing the code.',
      }
    : {
        label: 'No public source code',
        note: 'No source repository is published for this tool. Check its own terms of use.',
      };
}

/** SPDX licence id → its canonical spdx.org page, or null for unknown/unasserted licences. */
export function licenseUrl(license: string | null | undefined): string | null {
  if (!license || license === 'NOASSERTION' || license === 'Other') return null;
  return `https://spdx.org/licenses/${license}.html`;
}

/** CollectionPage wrapper so listing pages carry a machine-readable dateModified. */
export function collectionPageSchema(name: string, path: string, dateModified: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${SITE_URL}${path}#page`,
    name,
    url: `${SITE_URL}${path}`,
    dateModified,
    inLanguage: 'en',
    isPartOf: { '@type': 'WebSite', url: `${SITE_URL}/`, name: 'Awesome AECO' },
    publisher: { '@id': ORG_ID },
  };
}

// ---------- Title and description length (Bing flags titles over 70 characters) ----------
export const TITLE_SUFFIX = ' | Awesome AECO';
export const MAX_TITLE = 70;
export const MAX_DESCRIPTION = 160;

/** Short category labels for titles, e.g. "Cost Estimation & Quantity Takeoff" -> "cost estimation". */
export const CATEGORY_LABELS: Record<string, string> = {
  'BIM (Building Information Modeling)': 'BIM',
  'CAD (Computer-Aided Design)': 'CAD',
  'Revit Plugins & Extensions': 'Revit plugin',
  'Simulation & Analysis': 'simulation',
  'Energy & Sustainability': 'energy',
  'Parametric & Computational Design': 'parametric design',
  'IoT & Smart Buildings': 'smart building',
  'Facility & Asset Management': 'facility management',
  'Generative Design': 'generative design',
  'Construction Automation & Robotics': 'construction robotics',
  'AI & Automation for AECO': 'AECO AI',
  'Digital Twins': 'digital twin',
  'GIS & Mapping': 'GIS',
  'Project Management': 'project management',
  'Cost Estimation & Quantity Takeoff': 'cost estimation',
};
export const categoryLabel = (category: string) =>
  CATEGORY_LABELS[category] ?? category.replace(/\s*\([^)]*\)/, '');

/**
 * Returns the first candidate that fits in MAX_TITLE with the site suffix. If none fits, tries
 * the last candidate without parentheses, then without its subtitle after a colon, then
 * truncates it at a word boundary.
 */
export function fitTitle(...candidates: string[]): string {
  const fits = (t: string) => (t + TITLE_SUFFIX).length <= MAX_TITLE;
  for (const c of candidates) if (fits(c)) return c + TITLE_SUFFIX;
  const last = candidates[candidates.length - 1];
  const noParens = last.replace(/\s*\([^)]*\)/g, '').trim();
  if (fits(noParens)) return noParens + TITLE_SUFFIX;
  const beforeColon = noParens.split(/:\s/)[0].trim();
  if (fits(beforeColon)) return beforeColon + TITLE_SUFFIX;
  const room = MAX_TITLE - TITLE_SUFFIX.length - 1;
  const cut = beforeColon.slice(0, room);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 20 ? cut.lastIndexOf(' ') : room).trimEnd()}…${TITLE_SUFFIX}`;
}

/** Trims a description to MAX_DESCRIPTION at a word boundary. */
export function fitDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= MAX_DESCRIPTION) return clean;
  const cut = clean.slice(0, MAX_DESCRIPTION - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}…`;
}
