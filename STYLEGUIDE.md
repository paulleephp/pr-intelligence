# Style Guide

## Tailwind & Prettier

**Tailwind classes are auto-sorted** by `prettier-plugin-tailwindcss` in this order:
Layout → Box Model → Typography → Visual → Interactive → Responsive

```bash
pnpm run format        # Auto-format all files (biome format --write)
pnpm run check         # Check formatting, lint and imports
```

Config in `.prettierrc.json`:

- 2-space indent
- Double quotes
- 100 char line width
- Trailing commas (ES5)
- Tailwind class sorting enabled

**IDE setup**: Enable "format on save" in VS Code.

## Colors and brand

"Greenbar" (user, 2026-12-04; D5, #81): the green-striped continuous paper that code used to be printed and reviewed on. One light theme, with no dark mode and no toggle. It replaces the dark palette adopted 2026-11-24.

The design prototype in [design/](./design/) (open `design/index.html`) is the source of truth for screens and components, and `design/css/tokens.css` holds every value below as a CSS custom property. The app uses the same tokens under shorter names (the mapping is in `planning/SPRINT6-TASKS.md`, S6-T1).

Don't introduce new colors in a component; add a token here first.

### Surfaces and paper

| Role | Value | Token |
|------|-------|-------|
| Page, darker stripe | `#d8eade` | `--surface-page` |
| Page, lighter stripe | `#e3f0e8` | `--surface-band` |
| Card | `#fcfefc` | `--surface-card` |
| Inset (tiles, boxes inside a card) | `#eaf4ee` | `--surface-inset` |
| Border | `#b3cebf` | `--surface-border` |

- **The whole page is one sheet of paper:** 40 px stripes and a strip with feed holes down each edge, one hole per stripe, scrolling with the content (`design/css/paper.css`). Strips are 40 px wide, 28 px below 1024 px and 12 px at 640 px and below.
- Content, header and footer never cover the holes.
- **Corners are nearly square:** cards and controls 4 px, insets 3 px.

### Text

| Role | Value | Token |
|------|-------|-------|
| Primary (headings, body) and wordmark | `#0c3529` | `--text-primary`, `--wordmark` |
| Secondary (labels, metadata) | `#35584b` | `--text-secondary` |
| Faint (hints, footnotes) | `#4b6a5e` | `--text-faint` |
| Placeholder in inputs (always on the card color) | `#577b6d` | `--text-placeholder` |

Text needs at least 4.5:1 on every surface it's used on, including both stripes; faint is the lowest of the three at 4.75:1. The placeholder color is only used inside inputs, on the card color, at 4.65:1 (user, 2026-12-05: lighter, so it doesn't look like an entered URL). Input borders, focus outlines and severity marks need 3:1.

### Controls

| Role | Value | Token |
|------|-------|-------|
| Primary button | `#0b6b4c`, white text, hover `#095a40` | `--cta-bg`, `--cta-text`, `--cta-bg-hover` |
| Input border | `#5d8674` | `--input-border` |
| Focus outline | `#0b6b4c` | `--focus` |
| Disabled primary button | background `--surface-border`, text `--text-secondary` (4.7:1), no hover change, `cursor: not-allowed` | no new token (S8-C31, #314) |
| Disabled secondary button | border `--surface-border`, text `--text-faint` (5.9:1 on the card), no hover change | no new token (S8-C31) |

- **Disabled buttons that explain why** use `aria-disabled="true"`, not `disabled`, so Tab still reaches them, and `aria-describedby` points at the text that says why (S8-C31, #319).

### Severity

| Level | Text | Mark (dot, bar) | Badge |
|-------|------|-----------------|-------|
| critical | `#a50f35` | `#a80f38` | **Solid** `#bd1540`, white text |
| high | `#8f3a00` | `#c24a00` | Tint `#ffeadb`, border `#e39a68` |
| medium | `#6b4e00` | `#ad8500` | Tint `#fff3c4`, border `#d3b24a` |
| low | `#0b5680` | `#2a8cc4` | Tint `#e2f2fb`, border `#8fc0dd` |
| none | `#45635a` | `#728f84` | Outline, border `#9dbbad` |

- Critical is the only solid badge, so it reads as its own level.
- Never show severity by color alone: badges and legends always include the label.

### Diff rows (D27, D28; #230)

R02's file blocks show the lines like a GitHub diff.

| Row | Sign | Background | Token |
|-----|------|------------|-------|
| Removed line | "−" | `#fbe8ea` | `--diff-removed-bg` |
| Added line (a changed check's new line) | "+" | `#e3f0e8` | `--diff-added-bg` (= `--surface-band`) |
| Route made public (an added `@Public()`) | "!" | `#faefd2` | `--diff-warning-bg` |
| Sign and text on the warning row | | `#6b4e00` | `--diff-warning-text` |

- Red and green mean only removed and added, as on GitHub. A route made public is neither, so it gets the "!" on its own amber tint, with a small "makes route public" tag.
- `--diff-warning-bg` is paler than medium severity's tint and `--diff-warning-text` has its own name (same value as medium's text), so the row doesn't read as medium severity. The text is 6.8:1 on the tint.
- "Files by severity" bars may be slightly under 3:1 against their track, because each has its label and count in text beside it.

### File status and PR state

| Item | Text | Notes |
|------|------|-------|
| added | `#17653f` | |
| modified | `#45635a` | Neutral: most common status, and must not resemble medium severity |
| removed / deleted | `#9c3345` | |
| renamed | `#1b5f85` | |
| copied | `#674791` | |
| Status badge border | `#b3cebf` | Transparent fill |
| PR open | `#08704a` | |
| PR merged | `#7437ba` | |
| PR closed | `#ab2b48` | |

### Drawings and terminal

Landing page only, except the printer, which also shows while "Analyzing PR" runs. Never on results.

| Role | Value | Token |
|------|-------|-------|
| Outline of the machines printed on the paper | `#8fb3a1` | `--print-ink` |
| Terminal case | `#dfede5` | `--case` |
| Terminal screen | `#194b39` | `--screen` |
| Text on the screen | `#9aeac1` | `--screen-text` |
| Heading, step titles and numbers on the screen | `#c4f7dc` | `--screen-bright` |

- Drawings are original, in pale greens, without brand names or severity colors. Each is its own SVG file (`design/illustrations/`), decorative, with `alt=""`.
- Text on the terminal is real HTML, never part of an image.
- Movement stops with `prefers-reduced-motion`.

### Typography

| Role | Font | Weights | Token |
|------|------|---------|-------|
| Body | IBM Plex Sans, falling back to the system UI font | 400–700 (one variable file) | `--font-body` |
| Display (title, wordmark, section headings) | IBM Plex Sans Condensed | 600 only | `--font-display` |
| Code, file paths, line numbers | IBM Plex Mono | 400 only | `--font-mono` |

**One weight each for Condensed and Mono (user, 2026-12-06, D17):** each extra weight is another font file every visitor downloads (Condensed 700 was 14 KB, Mono 500 10 KB). Don't use `font-bold` with the display font or `font-medium`/`font-semibold` with mono: the file isn't loaded, so browsers draw a fake bold. Adding a weight back is a design decision for the user.

### Usage rules

- **The page title and section headings** are solid primary text in the display font. No gradient text.
- **Line counts (+/−)** use the file status colors (added, removed), so they don't compete with severity.
- **Form errors:** the message uses critical text and the input border uses the critical mark. Critical red is the only "something is wrong" color.
- **Severity colors are only for severity** and form errors, never decoration.

### Brand mark

- **Mark:** [design/brand/mark.svg](./design/brand/mark.svg), three diff lines on a sheet of greenbar paper with feed holes (D7, #84). It has its own colors, not tokens.
- **Tab icon:** [design/brand/favicon.svg](./design/brand/favicon.svg), a simplified version without feed holes and with wider diff lines, for 16 to 32 px. In the app it goes where the App Router expects icon files (check `node_modules/next/dist/docs/`).
- **Header:** mark at 28px + wordmark "PR Intelligence" in primary text, bold display font. The tagline sits on the wordmark's baseline.
- Don't recolor the mark or pair it with an emoji.

## Accessibility

- **No redundant ARIA roles** (user, 2026-12-02; W3C's first rule of ARIA). Use native elements for their meaning (`<table>`, `<ul>`, `<button>`, `<dl>`) and don't add `role` attributes that repeat or restore it. Don't switch off Biome's `noRedundantRoles` or other a11y lint rules to make room for them.
- **Don't change `display` on table elements.** A different layout at another width is a separate element (e.g. a list on phones), hidden with `display: none` outside its range, so only one is in the accessibility tree.
- **A card that sits in a different place at another width is rendered once per place,** each copy hidden with `display: none` outside its range, never moved with CSS `order` or grid placement, so screen readers and Tab follow the screen. Example: the results grid from 1024 px has two columns (left Project info and Risk indicators, right Line changes and Files by severity), and Files by type goes at the end of whichever column is shorter without it, measured in the browser, ties going right, measured again when the columns change size. The copy is picked before the first paint, so nothing jumps. The columns don't always end together: the space under the shorter one is at most Files by type's height plus the gap. The loading skeleton keeps Files by type on the left; it's far down the view.
- Labels a screen reader needs but the design doesn't show go in visually hidden text (a CSS class), not in ARIA attributes, where a native element can carry them.
- Never show severity or verdicts by color alone (see "Severity").

## Images (S7-T15, 2026-12-23)

The app has no Next.js image component since the move to Vite (#214). Images are plain `<img>` elements:
- Always give `alt` (`alt=""` for decorative images) and `width` and `height`, so nothing shifts while they load.
- GitHub avatars go through `Avatar` (`app/components/Avatar.tsx`): it asks GitHub for the right size with `s=<pixels>` and adds a `2x` source for retina screens.
- Images below the first screen get `loading="lazy"`; the first screen's images load eagerly (the default).

## Public Assets

Store static files in `/public/` and reference by path:

```
public/
├── images/
│   ├── icons/
│   ├── ui/
│   └── logos/
├── fonts/
└── data/
```

Use `<img>` for images, except single-color icons that follow the text color: those are CSS masks (below).

**Graphic assets are separate files** (user, 2026-12-02), in the app and in `design/`: no inline `<svg>` markup in components or HTML. Icons live in `public/images/icons/` (app) or `design/icons/` (prototype).
- An icon that must follow the text color (`currentColor`) is drawn as a CSS mask: the `.svg` file as `mask-image` on an element with `background-color: currentColor` (`bg-current`). An `<img>` can't inherit `currentColor`.
- An icon with a fixed color may use `<img>`.
- Decorative icons stay hidden from screen readers (`aria-hidden="true"` on the masked element, `alt=""` on an `<img>`).
- **Links that open a new tab** (`target="_blank" rel="noopener"`) end with the external icon as an `<img>` whose `alt` is "(opens in a new tab)", kept on the same line as the last word (`nowrap`). White `external.svg` on filled buttons, `external-dark.svg` (`--text-secondary`) on white cards (D31).

**Don't store**: Secrets, dynamic uploads, files >5MB, sensitive data.

## Testing

See **[TESTING.md](./TESTING.md)** for comprehensive testing guide.

Quick reference:

```bash
pnpm test                  # Watch mode
pnpm test --run         # Run once
pnpm run test:ui           # Browser UI
pnpm run test:coverage     # Coverage report
```
