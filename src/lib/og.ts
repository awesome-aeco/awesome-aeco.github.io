/**
 * Per-page social cards (1200x630 PNG) in the Maker Blueprint style of brand/og-card.png:
 * drafting grid, thick black frame, yellow eyebrow label, black display title with a hard
 * yellow shadow, mono chips and the square brand mark. Rendered at build time with Satori
 * (layout to SVG) and resvg (SVG to PNG); see src/pages/og/[...slug].png.ts.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

export interface OgCard {
  eyebrow: string;
  title: string;
  subtitle?: string;
  chips?: string[];
}

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

// Brand palette (brand/README.md). Hex values are fine here: this is an image, not site CSS.
const INK = '#111111';
const PAPER = '#fcfcfa';
const GRID = '#cfe3f6';
const YELLOW = '#ffd600';
const BLUE_DEEP = '#1565c0';

const root = process.cwd();
const font = (pkg: string, file: string) => readFileSync(resolve(root, 'node_modules/@fontsource', pkg, 'files', file));

let fonts: Parameters<typeof satori>[1]['fonts'] | null = null;
function loadFonts() {
  fonts ??= [
    { name: 'Archivo', data: font('archivo', 'archivo-latin-900-normal.woff'), weight: 900, style: 'normal' },
    { name: 'Archivo', data: font('archivo', 'archivo-latin-600-normal.woff'), weight: 600, style: 'normal' },
    { name: 'JetBrains Mono', data: font('jetbrains-mono', 'jetbrains-mono-latin-700-normal.woff'), weight: 700, style: 'normal' },
    { name: 'JetBrains Mono', data: font('jetbrains-mono', 'jetbrains-mono-latin-500-normal.woff'), weight: 500, style: 'normal' },
  ];
  return fonts;
}

// No system fonts: every glyph in the card comes from the bundled woff files, and loading the
// system font database on each render made resvg about 20x slower.
const RESVG_FONTS = { loadSystemFonts: false } as const;

// The brand mark is rasterised once (2x for sharpness) and embedded as PNG: a nested SVG
// image is re-parsed on every render.
let markUri: string | null = null;
function mark(): string {
  if (!markUri) {
    const svg = readFileSync(resolve(root, 'public/brand/icon.svg'));
    const png = new Resvg(svg, { fitTo: { mode: 'width', value: 380 }, font: RESVG_FONTS }).render().asPng();
    markUri = `data:image/png;base64,${png.toString('base64')}`;
  }
  return markUri;
}

const gridUri = (() => {
  const step = 30;
  let d = '';
  for (let x = step; x < OG_WIDTH; x += step) d += `M${x} 0V${OG_HEIGHT}`;
  for (let y = step; y < OG_HEIGHT; y += step) d += `M0 ${y}H${OG_WIDTH}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}"><rect width="100%" height="100%" fill="${PAPER}"/><path d="${d}" stroke="${GRID}" stroke-width="1.5"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
})();

/** Clip text to a character budget at a word boundary. */
function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max * 0.6)).replace(/[,;:.]$/, '')}…`;
}

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
  type,
  props: { style, children, ...extra },
});

function titleSize(title: string): number {
  if (title.length <= 14) return 96;
  if (title.length <= 22) return 80;
  if (title.length <= 32) return 66;
  if (title.length <= 46) return 56;
  return 46;
}

export function cardTree(card: OgCard): Node {
  const title = clip(card.title, 64);
  const size = titleSize(title);
  const chips = (card.chips ?? []).filter(Boolean).slice(0, 5).map((c) => clip(c, 24));

  return h(
    'div',
    { width: OG_WIDTH, height: OG_HEIGHT, display: 'flex', position: 'relative', backgroundColor: PAPER, fontFamily: 'Archivo' },
    [
      h('img', { position: 'absolute', top: 0, left: 0, width: OG_WIDTH, height: OG_HEIGHT }, undefined, {
        src: gridUri,
        width: OG_WIDTH,
        height: OG_HEIGHT,
      }),
      // Frame
      h('div', {
        position: 'absolute',
        top: 14,
        left: 14,
        right: 14,
        bottom: 14,
        border: `8px solid ${INK}`,
        display: 'flex',
      }),
      // Content
      h(
        'div',
        {
          position: 'absolute',
          top: 60,
          left: 70,
          right: 70,
          bottom: 56,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'flex-start',
        },
        [
          h('img', { width: 190, height: 190, marginRight: 50, marginTop: 6 }, undefined, {
            src: mark(),
            width: 190,
            height: 190,
          }),
          h('div', { display: 'flex', flexDirection: 'column', flex: 1, height: '100%' }, [
            h(
              'div',
              {
                display: 'flex',
                alignSelf: 'flex-start',
                backgroundColor: YELLOW,
                border: `4px solid ${INK}`,
                padding: '6px 16px',
                fontFamily: 'JetBrains Mono',
                fontWeight: 700,
                fontSize: 26,
                letterSpacing: 1,
                color: INK,
                textTransform: 'uppercase',
              },
              clip(card.eyebrow, 40)
            ),
            h(
              'div',
              {
                display: 'flex',
                marginTop: 26,
                fontWeight: 900,
                fontSize: size,
                lineHeight: 1.05,
                color: INK,
                textShadow: `${Math.round(size / 16)}px ${Math.round(size / 16)}px 0 ${YELLOW}`,
              },
              title
            ),
            card.subtitle
              ? h(
                  'div',
                  { display: 'flex', marginTop: 22, fontWeight: 600, fontSize: 30, lineHeight: 1.3, color: INK },
                  clip(card.subtitle, size > 66 ? 150 : 120)
                )
              : null,
            h('div', { display: 'flex', flex: 1 }),
            h(
              'div',
              { display: 'flex', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
              [
                h(
                  'div',
                  { display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: 12, maxWidth: 620 },
                  chips.map((c) =>
                    h(
                      'div',
                      {
                        display: 'flex',
                        border: `3px solid ${INK}`,
                        backgroundColor: PAPER,
                        padding: '6px 12px',
                        fontFamily: 'JetBrains Mono',
                        fontWeight: 700,
                        fontSize: 22,
                        color: INK,
                      },
                      c
                    )
                  )
                ),
                h(
                  'div',
                  { display: 'flex', fontFamily: 'JetBrains Mono', fontWeight: 700, fontSize: 28, color: BLUE_DEEP },
                  'awesome-aeco.org'
                ),
              ]
            ),
          ].filter(Boolean)),
        ]
      ),
    ]
  );
}

export async function renderCard(card: OgCard): Promise<Buffer> {
  const svg = await satori(cardTree(card) as unknown as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: loadFonts(),
  });
  return new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH }, font: RESVG_FONTS }).render().asPng();
}
