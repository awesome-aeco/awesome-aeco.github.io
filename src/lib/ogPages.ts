/**
 * Which pages get their own social card, and what it says. Shared by the image endpoint
 * (src/pages/og/[...slug].png.ts) and BaseLayout (og:image), so the two always agree.
 * Pages not listed here use the site-wide brand/og-card.png.
 */
import { loadCatalog, formatNumber } from './data';
import {
  CATEGORY_INTROS,
  categoryLabel,
  categoryPath,
  entryLicense,
  groupTags,

  toolPath,
} from './seo';
import { LEARN_TOPICS, learnPath } from './learn';
import { GUIDES, guidePath } from './guides';
import type { OgCard } from './og';

let cache: Map<string, OgCard> | null = null;

export function ogCards(): Map<string, OgCard> {
  if (cache) return cache;
  const catalog = loadCatalog();
  const cards = new Map<string, OgCard>();

  for (const e of catalog.entries) {
    const lic = entryLicense(e);
    cards.set(toolPath(e), {
      eyebrow: `${categoryLabel(e.category)} tool`,
      title: e.name,
      subtitle: e.description,
      chips: [
        e.github?.stars != null ? `${formatNumber(e.github.stars)} stars` : '',
        e.github?.language ?? '',
        lic?.spdx ?? (lic && lic.label.length <= 20 ? lic.label : ''),
        e.github?.archived ? 'Archived' : '',
      ],
    });
  }

  for (const category of catalog.categories) {
    const entries = catalog.entries.filter((e) => e.category === category);
    const short = category.replace(/\s*\([^)]*\)/, '');
    cards.set(categoryPath(category), {
      eyebrow: 'Category',
      title: `Open-source ${short} tools`,
      subtitle: CATEGORY_INTROS[category],
      chips: [`${entries.length} tools`, 'Ranked by stars'],
    });
  }

  for (const g of groupTags(catalog)) {
    if (g.entries.length < 2) continue; // thin tag pages are noindex
    cards.set(`/tags/${g.slug}/`, {
      eyebrow: 'Standard & tag',
      title: `Open-source ${g.label} tools`,
      subtitle: `${g.entries.length} curated open-source ${g.label} tools for architecture, engineering, construction and operations.`,
      chips: [`${g.entries.length} tools`],
    });
  }

  for (const t of LEARN_TOPICS) {
    cards.set(learnPath(t.slug), {
      eyebrow: 'Explanation',
      title: `What is ${t.short}?`,
      subtitle: t.summary,
      chips: ['openBIM standard', 'Tested code'],
    });
  }

  for (const g of GUIDES) {
    cards.set(guidePath(g.slug), {
      eyebrow: 'Guide',
      title: g.headline,
      subtitle: g.description,
      chips: [`${g.toolIds.length} tools compared`],
    });
  }

  cards.set('/manifesto/', {
    eyebrow: 'Manifesto & Strategy',
    title: 'The Awesome AECO Manifesto',
    subtitle:
      'Reuse before rebuilding, zero pay-to-play, open formats for the built environment, and equal visibility for independent builders.',
    chips: ['CC0-1.0 Commons', 'Zero Pay-to-Play', 'Human & AI-Native'],
  });

  cache = cards;
  return cards;
}

/** "/tools/ifcopenshell/" -> "tools/ifcopenshell" (the image lives at /og/<slug>.png). */
export const ogSlug = (path: string) => path.replace(/^\/|\/$/g, '');
export const ogImagePath = (path: string) => (ogCards().has(path) ? `/og/${ogSlug(path)}.png` : null);
