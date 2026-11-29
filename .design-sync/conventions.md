# Awesome AECO — how to build with this system

**Tokens-only system.** There are no JS components (`window.AwesomeAECO` is empty). Build UI from plain HTML/JSX styled with the CSS custom properties and the handful of utility classes in `components/bundle.css` / `tokens.css`. Read `tokens.css` and the brand guideline (linked from `guidelines/index.md`) before styling.

## Look: "Maker Blueprint"
Thick black outlines, hard offset shadows (never blurred), near-square corners, flat primary colors on a light drafting-grid page. Blueprint blue = brand/links, maker yellow = highlights and primary buttons, signal red = the compass and sponsor accents.

## Setup
No provider needed. Fonts (Archivo, Inter, JetBrains Mono) load from Google Fonts via the stylesheet's `@import`. Put `class="bg-drafting-grid"` on the page root for the grid paper background. Dark mode follows the OS setting automatically; force it with `data-theme="dark"` (or opt out with `data-theme="light"`) on the root element — semantic tokens flip to navy paper, slate outlines and Blueprint Blue Deep shadows. Always style with the semantic tokens (`--bg-page`, `--ink-primary`, `--border-color`, `--accent`) so both themes work; use raw colors like `--maker-yellow` only where they stay the same in both.

## Tokens (use `var(--name)`)
- Surfaces/text: `--bg-page`, `--bg-paper`, `--bg-surface`, `--ink-primary`, `--ink-muted`, `--ink-inverse`, `--sponsor-tint`
- Brand: `--accent` (text-safe link/accent blue), `--accent-hover`, `--highlight`, `--danger`; raw `--blueprint-blue`, `--blueprint-cyan`, `--signal-red`, `--maker-yellow`, `--ink-black`
- Lines: `--border-width` (3px: cards, buttons, panels), `--border-width-thin` (2px: chips, inputs, labels), `--border-color`, `--radius-sm`, `--radius-md`, `--radius-pill`
- Depth: `--shadow-hard`, `--shadow-hard-sm`, `--shadow-hard-yellow`
- Type: `--font-display` (headings, 800–900), `--font-body`, `--font-mono` (labels, tags, stats); sizes `--text-xs` … `--text-4xl`
- Spacing: `--space-1`, `--space-2`, `--space-3`, `--space-4`, `--space-6`, `--space-8`, `--space-12`

## Utility classes
| Class | Use |
|---|---|
| `.bg-drafting-grid` | page/section background with the drafting grid |
| `.eyebrow` | yellow mono label above a heading |
| `.wordmark` | uppercase display type with yellow offset shadow |
| `.btn-maker` | primary button (yellow, hard shadow, lifts on hover) |
| `.btn-outline` | secondary button (paper, hard shadow) |
| `.card-maker` | outlined card with hard shadow |
| `.sponsor-card` | paid/sponsor block — always label it; keep it apart from curated content |
| `.tag-mono` | small uppercase mono tag in accent color |

Don't invent other classes; compose layout with inline styles or your own CSS using the tokens above.

## Example
```jsx
<main className="bg-drafting-grid" style={{ padding: "var(--space-12) var(--space-6)" }}>
  <span className="eyebrow">Open-Source AECO</span>
  <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "var(--text-3xl)", margin: "var(--space-4) 0" }}>
    Find the right tool before you build
  </h1>
  <article className="card-maker" style={{ maxWidth: 420 }}>
    <span className="tag-mono">BIM · IFC</span>
    <h3 style={{ fontFamily: "var(--font-display)" }}>IfcOpenShell</h3>
    <p style={{ color: "var(--ink-muted)" }}>Open-source IFC toolkit and geometry engine.</p>
    <a className="btn-maker" href="#">View tool</a>
  </article>
</main>
```
