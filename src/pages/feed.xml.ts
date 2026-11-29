import type { APIRoute } from 'astro';
import { formatNumber } from '../lib/data';
import { loadWeeklyReports, weekNumber, weekYear, weekRangeLabel } from '../lib/weekly';
import { SITE_URL } from '../lib/seo';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = () => {
  const reports = loadWeeklyReports().slice(0, 52);
  const items = reports
    .map((r) => {
      const url = `${SITE_URL}/movers/${r.slug}/`;
      const risers = r.risers
        .slice(0, 5)
        .map((m) => `<li>${esc(m.name)}: +${formatNumber(m.delta)} stars (${formatNumber(m.stars)} total)</li>`)
        .join('');
      const added = r.added.map((a) => `<li>${esc(a.name)} (${esc(a.category)})</li>`).join('');
      const html = [
        risers ? `<p>Fastest-growing repositories:</p><ol>${risers}</ol>` : '<p>No tracked repository gained stars.</p>',
        added ? `<p>Added to Awesome AECO:</p><ul>${added}</ul>` : '',
        `<p><a href="${url}">Full report</a></p>`,
      ].join('');
      return `    <item>
      <title>${esc(`Open-source AECO movers: week ${weekNumber(r.week)}, ${weekYear(r.week)} (${weekRangeLabel(r)})`)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(r.publishedAt).toUTCString()}</pubDate>
      <description>${esc(html)}</description>
    </item>`;
    })
    .join('\n');

  const lastBuild = reports[0] ? new Date(reports[0].publishedAt).toUTCString() : new Date().toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Awesome AECO: weekly open-source movers</title>
    <link>${SITE_URL}/movers/</link>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Weekly fastest-growing open-source tools for Architecture, Engineering, Construction and Operations (AECO), plus tools newly added to the Awesome AECO directory.</description>
    <language>en</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <image>
      <url>${SITE_URL}/brand/icon.png</url>
      <title>Awesome AECO: weekly open-source movers</title>
      <link>${SITE_URL}/movers/</link>
    </image>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
