# AGENTS.md — House of Nabl

## Build & Dev Commands

```bash
npm run dev      # Start Vite dev server (port 3000, auto-open)
npm run build    # Production build to dist/
npm run preview  # Preview production build locally
```

No lint, typecheck, or test commands exist. No lint config, TypeScript, or test framework is installed.

## Project Overview

Vanilla JS e-commerce gallery site. Vite builds from `index.html` at root. Entry point: `/src/js/app.js`. Styles: `/src/css/styles.css`. Two runtime deps: GSAP 3.15 (animations), Lenis 1.3.23 (smooth scroll). Body font: Roboto. Heading font: Anton. Note font: Motterdam. No framework (React/Vue/etc.).

## File Structure

```
index.html
src/
  css/styles.css
  js/
    app.js
    smoothScroll.js
    mobileMenu.js
    sizeGuide.js
    utils/
      dom.js
      data.js
    animations/
      reveal.js
      hover.js
      tilt.js
    focus/
      index.js
      state.js
      overlay.js
      clone.js
      gallery.js
      panel.js
      indicator.js
      note.js
public/
  data/products.json
  data/size-guide.json
  img/
  font/
```

## Module Architecture

- `src/js/app.js` — init orchestrator (imports all modules, runs on DOMContentLoaded)
- `src/js/smoothScroll.js` — Lenis smooth scroll setup with ScrollTrigger registration
- `src/js/mobileMenu.js` — mobile-only hamburger drawer: full-screen black menu with items in Anton (`--font-heading`), GSAP fade/slight-rise open and fade-out close (gated by `visibility` so the closed overlay never blocks taps), `prefersReducedMotion` snap; focuses Close on open; `aria-expanded`/`aria-hidden` sync; closes via toggle, Close, item click, or Escape. Hidden on desktop and while `body.focus-active`
- `src/js/sizeGuide.js` — size guide sheet: lazily fetches `/data/size-guide.json` and builds the dialog on first open; any element with a `data-size-guide` attribute opens it (header button, mobile-menu item, product-panel "Size guide" link), and a non-empty value preselects that category (`tops`, `jeans`, `belts`, `native`, `agbada`, `sokoto`, `fila`, `one-size`). Category + cm/in chips (`aria-pressed`), body-measurement table (stored in cm, converted to inches rounded to 0.25; `{ "max": n }` / `{ "min": n }` render as "Up to n" / "n+", strings pass through unconverted), optional per-category `notes` (label + text, e.g. Tall, Made to measure), per-category how-to-measure list, call-us help row. Desktop: white sheet right-aligned inside `--focus-pad` over the frosted backdrop; mobile: full-screen. Window capture-phase `keydown` handles Escape (stops propagation so focus mode stays open underneath) and a Tab focus trap; focus returns to the trigger (or the hamburger when opened from the menu). `body.size-guide-open` locks scroll; whole root is `data-lenis-prevent`
- `src/js/utils/dom.js` — shared DOM utilities: `isMobile()`, `lockScroll()`, `unlockScroll()`, `formatPrice()`, `prefersReducedMotion()`
- `src/js/utils/data.js` — product data fetching: `fetchProducts()` (fetches `/data/products.json`), `getProductById()`, `fetchSizeGuide()` (fetches `/data/size-guide.json`)
- `src/js/animations/reveal.js` — scroll-triggered GSAP/ScrollTrigger reveal (y 60→0, opacity 0→1, stagger 0.15s)
- `src/js/animations/hover.js` — gallery image hover (dim others in same row, scale up). Gated behind `(pointer: fine)` media query. Guards via `body.focus-active` class.
- `src/js/animations/tilt.js` — 3D tilt cards: JS-wraps `.hero__img` in a `.hero__tilt` frame + `.hero__tilt-gleam` overlay; `pointermove` drives `rotateX`/`rotateY`/`z` on the wrapper via `gsap.quickTo` with `transformPerspective`. Gated behind `(pointer: fine)`, `prefersReducedMotion()`, `body.focus-active`. `initTilt(scope)` — optional selector scope (defaults to all `.hero__img`).
- `src/js/focus/index.js` — focus mode orchestrator: `openFocus()`, `closeFocus()`, `initFocus()`
- `src/js/focus/state.js` — shared focus state: `isFocusActive`, `isClosing`, `focusData`, `cartCount`
- `src/js/focus/overlay.js` — overlay creation and animation
- `src/js/focus/clone.js` — FLIP clone creation and reversal animation (`flipOut`)
- `src/js/focus/gallery.js` — gallery creation (slide count data-driven, defaults to 4 identical copies unless `product.views` supplies more), scroll handling (rAF-throttled), `scrollGalleryTo()`
- `src/js/focus/panel.js` — product panel + button creation with dynamic sizes and color swatches from product data; `inStock: false` renders a disabled "Sold out" CTA; mobile `maxH` is visual-viewport based
- `src/js/focus/indicator.js` — scroll indicator with clickable thumbnails (`createIndicator(src, count)`; only rendered when the gallery has 2+ slides)
- `src/js/focus/note.js` — designer's note creation from `product.note` in data (returns `null` when absent), positioning, and animation

## Data Flow

- `data/products.json` — single source of truth for product catalog is `public/data/products.json` (the only tracked copy; fetched at runtime via `fetchProducts()`) — there is NO root `data/` copy, keep them from drifting (do not recreate the duplicate)
- Each product has an `id` (e.g., `"nabl-001"`) and an `imageKey` (e.g., `"image 3"`); `colors` (swatches), `note` (designer's note), `inStock` (sold-out CTA), and `sizeGuide` (size-guide category id; the panel shows a "Size guide" link beside the Size label when the product has more than one size) are all consumed by the panel
- Gallery images in `index.html` have `data-product-id` attributes linking them to products
- `getProductById(data, id)` looks up products by ID — no more filename regex parsing
- Order intent is currently phone-based only (number shown + `tel:` link in footer). A `wa.me` WhatsApp deep link is NOT wired yet — "Add to Cart" only increments the header counter
- `public/data/size-guide.json` — size guide content: intro, help line, phone, `categories` (each with `fit`, `columns`, `rows` in cm as numbers, `[min, max]` ranges, `{max}`/`{min}` open ranges or plain strings, optional `notes`, and `measure` keys; columns are body measurements unless the label says "garment" — native-wear sources publish finished-garment sizes). Research and sources behind the numbers: `docs/research/size-guides.md` and `howToMeasure` steps
- Contact email `info@houseofnabl.com` in footer

## Code Style Guidelines

### Imports
- Default imports for libraries: `import gsap from 'gsap'`, `import Lenis from 'lenis'`
- Named imports for subpath/local: `import { ScrollTrigger } from 'gsap/ScrollTrigger'`
- Named imports for local modules: `import { initHover } from './animations/hover.js'`
- Order: third-party defaults → third-party named → local relative
- Always include `.js` extension in local imports

### Strings
- Single quotes for all JS strings (`'expo.out'` not `"expo.out"`)
- Template literals (backticks) only for interpolation or multi-line strings
- `\u20A6` for Naira symbol if needed

### Functions
- Named `function` declarations for all module-level functions
- Arrow functions for callbacks, event handlers, iteration, GSAP callbacks
- Single-param arrows omit parens in `.forEach()` but use parens in event listeners

### Exports
- Named exports only — `export function initX()` inline on declaration
- No `export default` anywhere

### Naming
- camelCase: variables, functions, parameters, object keys
- ALL_CAPS: only for `CONFIG` object (module-level constants config)
- PascalCase: third-party constructors (`Lenis`, `ScrollTrigger`)
- CSS classes: BEM (`hero__row`, `hero__img`, `hero__row--desktop`, `hero__focus-panel-btn`)
- CSS custom properties: kebab-case (`--color-primary`, `--space-lg`)

### Formatting
- 2-space indentation, no tabs
- Semicolons always present
- Trailing commas on multi-line object literals
- Single-line objects (GSAP inline configs) omit trailing commas
- One space after keywords (`if (`, `function name(`)
- One space around binary operators
- No space inside parentheses
- One blank line between function definitions

### Error Handling
- Guard clause early returns only (no try/catch, no throw, no logging)
- Preconditions checked at top of function: `if (!element) return;`
- Module-level `let` state guards: `if (isFocusActive) return;`

### Comments & JSDoc
- None present in codebase. The code relies entirely on descriptive identifier names.

## Key Interaction Patterns

### Focus Mode Entry (openFocus)
1. Kill hover tweens, clear z-index on clicked image, focus it (`tabIndex = -1` so cleanup can restore focus)
2. Fetch product data by `data-product-id`
3. Record `getBoundingClientRect()` (First position)
4. Calculate target rect via `calculateTargetRect()` (centered, accounting for panel)
5. Create overlay (z-index: 100), content wrapper (z-index: 101), gallery, clone (z-index: 102), panel group, indicator, note
6. Clone animates from grid position to gallery position using GSAP `x`, `y`, `scaleX`, `scaleY` with `transformOrigin: '0 0'`
7. On FLIP complete: clone fades out, gallery fades in, panel slides up (drawer reveal), note appears
8. Clicking a gallery image or indicator thumbnail scrolls gallery to that image

### Gallery Scroll (onGalleryScroll)
- Listens to native `scroll` event on gallery element (Lenis passes through via `data-lenis-prevent`)
- Throttled via `requestAnimationFrame` for performance
- Computes overlap ratio for each image against gallery's visible rect
- Fully visible images: opacity 1, blur 0px
- Partially/not visible images: opacity 0.4, blur 8px
- Updates indicator's active thumbnail and counter

### Scroll Indicator (desktop only)
- Absolute left, bottom-aligned, frosted glass pill (blur 12px, 70% white)
- Shows "Scroll" label, counter (01/04), and 4 image thumbnails
- Only rendered when a product gallery has 2+ slides (`viewCount > 1`); single-image products show no indicator/counter
- Thumbnails are real `<button type="button">` elements; the active one carries `aria-current="true"`
- Active thumbnail has thin black outline; inactive ones at 30% opacity
- Clicking a thumbnail scrolls the gallery to that image (via shared `scrollGalleryTo()`)
- Has `pointer-events: auto` (parent content wrapper is `pointer-events: none`)

### Panel
- 332px wide, right-aligned, bottom-aligned on desktop
- Contains: collection name (uppercase, 12px, stone-400), product name (25px Anton), description, size selector (dynamic from product data), color swatches (dynamic from `product.colors`), delivery info, CTA button with "Add to Cart" + price spaced apart
- Panel slides up from below (translateY drawer animation)
- On mobile: details are a vertically scrollable sheet — full-width `object-fit: contain` image (never cropped), the card below it peeks `--focus-peek` (96px) at the fold, and the CTA sits at the card's end, reached by scrolling. Only desktop fits all information in the viewport
- Out-of-stock products (`inStock: false`) render a disabled "Sold out" CTA (`.is-sold-out`, `aria-disabled`)
- Size selection: `<button type="button">` options with `aria-pressed`, toggle `.selected` class (black border), only one active at a time, first size selected by default
- Color swatches: same single-select pattern, `aria-label` = color name, first selected by default
- Size/swatch rows use `flex-wrap: wrap` (7 jean sizes wrap on narrow phones)
- Desktop `.hero__focus-panel-wrapper` is capped at `calc(100vh - 2 * var(--focus-pad))` with `overflow-y: auto`
- Mobile scroll sheet: `.hero__focus-content` becomes the scroller (`overflow-y: auto`, `pointer-events: auto`, `padding-top: var(--header-height)`, `data-lenis-prevent`); `.hero__focus-gallery--mobile` is `calc(100dvh - var(--header-height) - var(--focus-peek))` tall with `object-fit: contain` images; the FLIP clone lands on the *contained image rect* (`computeMobileTarget()`, aspect-matched inside the measured gallery box) so `object-fit: cover` at the grid start seamlessly matches the `contain` destination
- Desktop focus opens with a stable First rect: `openFocus` flattens the `.hero__tilt` wrapper and resets the hover scale (`scale: 1`) synchronously before `getBoundingClientRect()`

### Header During Focus Mode
- Header becomes `position: fixed; z-index: 200` with transparent background
- Shows "Close" button (replaces logo), "House of Nabl", Size Guide, Cart counter
- Close button is a `<button type="button">` element with underline text

### Cart
- Module-level `cartCount` variable incremented on "Add to Cart" click
- Header cart display updates via `updateCartDisplay()`
- Cart count persists across focus sessions

### 3D Tilt Cards (tilt.js)
- Runs on `(pointer: fine)` only; flat under `prefers-reduced-motion` and while `body.focus-active`
- Each `.hero__img` is JS-wrapped in a `.hero__tilt` frame with a `.hero__tilt-gleam` overlay (frame becomes the grid item)
- `pointermove` maps cursor offset (-0.5…0.5) to `rotateX`/`rotateY` (±10°) and tracks the gleam's radial highlight via CSS custom props (`--gx`/`--gy`)
- `pointerenter` pops `z` to 30px; `pointerleave` resets all to 0
- All 3D transforms (`rotateX`/`rotateY`/`z`, `transformPerspective: 900`) animate on the **wrapper**, not the img — this keeps the FLIP clone (`img.cloneNode(true)`) clean and avoids clashing with `hover.js` (which owns img scale/opacity)
- `gsap.quickTo` set up once per axis for sub-frame smoothing
- `.hero__row` uses `overflow: visible` so the active card can float over dimmed siblings; perspective scaling covers corner gaps

## State Management
- Focus state managed via `src/js/focus/state.js` with getter/setter functions
- Pattern: `getIsFocusActive()`, `setIsFocusActive(val)`, etc.
- `focusData` stores all runtime state for the current focus session
- Guards at top of each entry/exit function with early returns

## DOM & Animations
- Use `document.querySelectorAll()` / `el.closest()` for DOM traversal
- GSAP for all animations (no CSS transitions/animations — except `prefers-reduced-motion` override)
- Animate only `transform` and `opacity` for 60fps compositor performance
- Use `gsap.to()` for forward animations, `gsap.fromTo()` when starting from a non-default state
- `gsap.killTweensOf()` before animating an element to prevent conflicts
- Use `overwrite: 'auto'` on GSAP tweens for interruption safety
- Use `will-change: transform, opacity` on animated clones
- `prefers-reduced-motion` respected: animations set to final state immediately via `flipOut`

## Lenis Integration
- Lenis intercepts all wheel/trackpad events by default
- Add `data-lenis-prevent` attribute to elements that need native scroll (gallery, mobile panel, desktop panel wrapper)
- `initSmoothScroll()` destroys any existing Lenis instance (`if (lenis) lenis.destroy()`) before recreating — safe to call repeatedly

## Responsive Breakpoints
- ≤ 768px: 2-column grid, `--space-md` padding, row min-height 220px
- ≥ 769px: 7-column grid, `--space-lg` padding, row min-height 125px
- `isMobile()` helper checks `window.innerWidth < 769`
- `(pointer: fine)` media query gates hover-only interactions
- `hero__row--mobile` and `hero__row--desktop` both exist in DOM; toggled via `display: none/grid`
- Mobile (≤768px) only: hidden `.header__size-guide`/`.header__collection`, cart + hamburger in `.header__right`, footer reduced to the contact column (center/right hidden, contact items centered) — Collection/Size Guide/Terms/Shipping live in the full-page black hamburger menu
- Desktop header adds a `Collection` nav item (`.header__collection`) before Size Guide

## CSS Conventions
- Plain CSS (no preprocessor)
- CSS custom properties in `:root` for all design tokens (color, font, spacing, typography scale)
- Stone palette: 900 (darkest) through 50 (lightest)
- Z-index scale: `--z-overlay` (100) through `--z-header-focus` (200)
- Focus mode tokens: `--focus-pad`, `--focus-gallery-width`, `--focus-panel-width`, `--focus-gap`
- `@font-face` for Freestyle Script and Motterdam (self-hosted in `/public/font/`)
- Google Fonts loaded via `<link>` in `index.html` head (Anton + Roboto)
- Reset via `* { box-sizing: border-box; margin: 0; padding: 0; }`
- `prefers-reduced-motion` media query at bottom of stylesheet
- `body.focus-active` class controls scroll lock + header positioning
- `.hero__tilt` / `.hero__tilt-gleam` classes for 3D tilt cards; `.hero__row` uses `overflow: visible`
- Use `min-height` on grid rows to prevent layout shift before images load
- Footer uses `::after` pseudo-element on `> span:not(:last-child)` for `/` separators
- `.bg-grid-dots` utility class for decorative grid + dot pattern backgrounds

## Design System Tokens

### Color — brand + Stone palette (code is source of truth)
- `--color-primary`: `#A4674C` (terracotta — links, focus rings, high-impact accents; never for long-form text)
- `--stone-900`: `#1C1917` (primary text, high-contrast surfaces)
- `--stone-800`: `#292524` (secondary text, dark elements, CTA background)
- `--stone-700`: `#44403C` (muted text, labels)
- `--stone-600`: `#57534E` (captions, secondary controls, running paragraph text)
- `--stone-500`: `#78716C` (placeholders, low-emphasis UI)
- `--stone-400`: `#A8A29E` (standard borders, dividers, micro-labels)
- `--stone-300`: `#D6D3D1` (light dividers, disabled surfaces)
- `--stone-200`: `#E7E5E4` (hover states, subtle component backgrounds)
- `--stone-100`: `#F5F5F4` (section backgrounds, header/footer/hero)
- `--stone-50`: `#FAFAF9` (global canvas background)

### Typography
- Anton: display/headings (product title 25px)
- Roboto: body, buttons, inputs, microcopy, navigation, links, collection labels (12px uppercase)
- Motterdam: designer's note only
- Size tokens: `--font-size-body` 1rem, `--font-size-small` 0.81rem, `--font-size-caption` 0.714rem
- Heads-up: the legacy design-system doc specified a 21px base type scale; the code uses 16px (1rem). The code is authoritative.

### Spacing scale (px)
- `--space-xs` 0.25rem (4px), `--space-sm` 0.5rem (8px), `--space-md` 1rem (16px), `--space-lg` 2rem (32px), `--space-xl` 3rem (48px)

### Z-index scale
- `--z-overlay` 100 (overlay), `--z-content` 101 (content wrapper + gallery), `--z-clone` 102, `--z-panel` 102, `--z-note` 102, `--z-indicator` 103, `--z-header-focus` 200 (fixed header in focus mode), `--z-menu` 210 (mobile menu), `--z-size-guide` 220 (size guide, above focus mode and the menu)

### CTA button (Add to Cart)
- `background: --stone-800`, `color: #fff`, font `--font-size-caption`, weight 600, letter-spacing -0.02em

### Accessibility & contrast checklist
- Running body text: never below `--stone-800` on stone-50/100; never `--stone-500` or lower for essential info
- Focus rings use `:focus-visible` (stone-900 on light controls, `--color-primary` on the dark CTA)
- Focus mode controls are real buttons (close, indicator thumbs, size options) with `aria-current` / `aria-pressed` state
- Focus returns to the clicked image on close; overlay is a `role="dialog"` labelled by the panel title

## Key Design Decisions
- Single data source: all product data in `public/data/products.json`, fetched at runtime
- Gallery images link to products via `data-product-id`, not filename regex parsing
- Focus logic split into 8 sub-modules under `src/js/focus/`
- CSS classes over inline styles — only runtime-computed positions stay inline
- Original logo kept as a DOM element reference (not HTML string) for safe restore on close
- rAF-throttled gallery scroll handler to avoid layout thrashing
- Desktop focus target rect is clamped to the content column (`--max-width` − 2 × `--focus-pad`) so browser zoom-out / 4K can't overflow it; a `resize` + `visualViewport.resize` listener (`syncFocusGeometry`) re-fits the clone/gallery/panel/note live while focus is open (removed in `cleanup()`)
- TLDR v1: 3D tilt transforms live on a JS-created `.hero__tilt` wrapper (not the img) so the FLIP clone and hover scale/opacity stay untouched
- `prefers-reduced-motion`: animations snap to final state (e.g. `flipOut`)
- `lockScroll()` compensates for scrollbar width via `padding-right` to prevent layout shift

## What NOT To Do
- Don't add a framework (React/Vue/etc.) without explicit request
- Don't add linting/prettier config unless asked
- Don't convert to TypeScript unless asked
- Don't create `.env` or commit secrets
- Don't introduce backend/database logic
- Don't add npm packages unnecessarily (only GSAP + Lenis are used)
- Don't create root-level `js/` or `css/` directories — all source lives under `src/`
- Don't use CSS transitions/animations — use GSAP for everything
- Don't use `export default` — named exports only
- Don't add product data to JS files — use `public/data/products.json` as single source
