# Awesome AECO — Maker Blueprint brand

The visual language of Awesome AECO, the curated open-source toolkit for
Architecture, Engineering, Construction and Operations. It reads like a
drafting table: blueprint-blue sheets, a red drafting compass, maker-yellow
highlights, thick black outlines and a light drafting grid behind everything.

## Logo

- **Primary horizontal logo** — compass-as-"A" over a blueprint sheet, with the
  stacked wordmark `AWESOME / AECO` (black, yellow offset shadow) and the
  `OPEN-SOURCE TOOLKIT` mono strapline. Use in headers, READMEs and media kits.
- **Square mark** — compass over a blue sheet and yellow "E" block, black frame,
  drafting grid. Use for favicons, the GitHub organization avatar and social icons.
- Keep the black outline on every logo element; never place the logo on a busy
  photo. On dark navy, the wordmark may switch to paper white.

## Color roles

| Token | Use |
|---|---|
| `--blueprint-blue` | Primary brand surface, links, focus rings (`--accent`) |
| `--signal-red` | The compass; commercial/sponsor accents only — never errors-as-decoration |
| `--maker-yellow` | Highlights: eyebrow labels, primary buttons, wordmark shadow |
| `--ink-black` | All outlines and body text in light mode |
| `--grid-line` | Drafting-grid backgrounds (`.bg-drafting-grid`) |
| `--sponsor-tint` | Background for any paid/sponsored block — always labeled |

## Shape and depth

- Outlines are thick and black: `var(--border-width)` (3px) solid `var(--border-color)` on cards, buttons and panels; `var(--border-width-thin)` (2px) on chips, inputs and small labels.
- Depth comes from hard offset shadows (`--shadow-hard`), never blur. In dark mode the shadows are Blueprint Blue Deep, because black does not show on navy.
- Corners are nearly square: `--radius-sm` (4px) for controls, `--radius-md` (8px) for cards.
- Buttons lift on hover (translate −2px, bigger hard shadow) and press flat on click.

## Type

- Display: **Archivo** 800–900, uppercase for wordmarks and hero headings.
- Body: **Inter** 400–600.
- Mono: **JetBrains Mono** 500–700 for eyebrows, tier tags, code and stats.

## Editorial neutrality

Sponsor and partner surfaces must always be visually separated from the
curated catalog (use `.sponsor-card` / `--sponsor-tint`) and labeled as such.
No visual treatment may imply a listing is paid placement.
