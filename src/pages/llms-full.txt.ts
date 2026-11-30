import type { APIRoute } from 'astro';
import { loadCatalog } from '../lib/data';
import { SITE_URL, toolPath, categoryPath, CATEGORY_INTROS, byStars, entryLicense } from '../lib/seo';

export const GET: APIRoute = () => {
  const catalog = loadCatalog();
  const lines: string[] = [
    '# Awesome AECO — full catalog',
    '',
    `> Every curated open-source tool in Awesome AECO (${catalog.entries.length} entries across ${catalog.categories.length} categories) for Architecture, Engineering, Construction and Operations. Generated ${catalog.generated_at.slice(0, 10)} from ${SITE_URL}/data/catalog.json (CC BY 4.0). Index: ${SITE_URL}/llms.txt`,
    '',
  ];

  for (const category of catalog.categories) {
    const entries = catalog.entries.filter((e) => e.category === category).sort(byStars);
    lines.push(`## ${category}`, '');
    if (CATEGORY_INTROS[category]) lines.push(CATEGORY_INTROS[category], '');
    lines.push(`Category page: ${SITE_URL}${categoryPath(category)}`, '');
    for (const e of entries) {
      const gh = e.github;
      const facts = [
        gh?.language,
        entryLicense(e) ? `license ${entryLicense(e)!.label}${entryLicense(e)!.note ? ` (${entryLicense(e)!.note})` : ''}` : null,
        gh?.stars != null ? `${gh.stars} stars` : null,
        gh?.pushed_at ? `last commit ${gh.pushed_at.slice(0, 10)}` : null,
        gh?.archived ? 'ARCHIVED' : null,
        e.tags.length ? `tags: ${e.tags.join(', ')}` : null,
      ].filter(Boolean);
      lines.push(`- [${e.name}](${SITE_URL}${toolPath(e)}): ${e.description}${facts.length ? ` (${facts.join('; ')})` : ''}`);
      const links = [e.github_url && `Source: ${e.github_url}`, e.website && `Website: ${e.website}`].filter(Boolean);
      if (links.length) lines.push(`  ${links.join(' · ')}`);
    }
    lines.push('');
  }

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
