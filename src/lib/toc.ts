import { slugify } from './seo';

export interface TocItem {
  id: string;
  label: string;
}

/**
 * Give every <h2> in rendered HTML a stable id (keeping ids that are already set) and return
 * the list for an "On this page" nav, so search engines can show jump links and answer
 * engines can cite a single section.
 */
export function addHeadingIds(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const out = html.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/g, (match, attrs = '', inner) => {
    const label = inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").trim();
    const existing = /\sid="([^"]+)"/.exec(attrs);
    if (existing) {
      toc.push({ id: existing[1], label });
      return match;
    }
    const base = slugify(label);
    let id = base;
    for (let n = 2; toc.some((t) => t.id === id); n++) id = `${base}-${n}`;
    toc.push({ id, label });
    return `<h2 id="${id}"${attrs}>${inner}</h2>`;
  });
  return { html: out, toc };
}
