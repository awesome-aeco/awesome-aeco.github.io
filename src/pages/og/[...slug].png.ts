import type { APIRoute } from 'astro';
import { ogCards, ogSlug } from '../../lib/ogPages';
import { renderCard } from '../../lib/og';
import type { OgCard } from '../../lib/og';

export function getStaticPaths() {
  return [...ogCards()].map(([path, card]) => ({ params: { slug: ogSlug(path) }, props: { card } }));
}

export const GET: APIRoute = async ({ props }) => {
  const png = await renderCard((props as { card: OgCard }).card);
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
