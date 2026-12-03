# AGENTS.md — House of Nabl

## Build & Dev Commands

```bash
npm run dev      # Start Vite dev server (port 3000, auto-open)
npm run build    # Production build to dist/
npm run preview  # Preview production build locally
python scripts/normalise_figures.py <in_dir> <out_dir>  # Normalise transparent figure cut-outs (needs Pillow)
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
    loader.js
    collection.js
    collectionMenu.js
    mobileMenu.js
    sizeGuide.js
    cart.js
    film.js
    utils/
      dom.js
      data.js
    focus/
      index.js
      state.js
      overlay.js
      clone.js
      gallery.js
      panel.js
      indicator.js
      note.js
scripts/
  normalise_figures.py
public/
  data/products.json
  data/size-guide.json
  img/
  video/
  font/
```

## Module Architecture

- `src/js/app.js` — init orchestrator (runs on DOMContentLoaded): smooth scroll, mobile menu, size guide, focus mode, then `await initCollection()` → `await runFilmIntro()` (falls back to `await runLoader(sources)` when it returns `false`) → `initReveal()`
- `src/js/smoothScroll.js` — Lenis smooth scroll setup with ScrollTrigger registration; `jumpTo(y)` jumps instantly (calls `lenis.resize()` first because Lenis caches the page height, which changes when the view switches)
- `src/js/loader.js` — first-screen loader (after the 365 · A Year of Cartier intro): `.loader` markup lives in `index.html` so it shows before JS; `runLoader(sources)` preloads every product hero, flashes loaded images in `.loader__frame` every 0.24s (kept slow on purpose so each photo registers), and eases the `000→100` counter toward the real loaded share (min 3.2s, max wait 8s; the count is presentation, not a strict image tally). At 100 it expands the frame onto the first `.look__img` rect while the loader background fades, then removes the loader and `body.is-loading`. Reduced motion: no flashing, quick fade
- `src/js/collection.js` — the homepage. `initCollection()` renders one `.look` per product (`.look__img` with `data-product-id` + `.look__meta`: collection, name, price) into `.collection__looks` and returns hero sources for the loader. Two views on `.collection[data-view]`: **vertical** (default, after serenacongiu.com — one centred column of identical `.look__frame`s, 3:4 at `--look-height` on desktop and full column width on mobile, 32px gaps, `object-fit: cover` images. The frame nearest the viewport centre is the active one: `updateActive()` (rAF-throttled on scroll/resize, reads all rects then writes) scales the whole frame — photo and frame together, never a width change or inner zoom — from 0.8 (mobile 0.86) up to 1 with a smoothstep over 0.9 frame heights, adds `.is-active`, and fades its meta in on desktop. Meta sits to the active frame's lower right on desktop and under every frame on mobile) and **horizontal** (after markclennon.com — one row scrolling sideways at `--look-strip-height`, meta overlaid on the bottom of the photo over a dark gradient scrim (light text, `pointer-events: none` so clicks reach the image), shown on hover/focus with GSAP on fine pointers, always shown on touch; vertical wheel is mapped to `scrollLeft`; the track gets `data-lenis-prevent` only in this view). The header `.header__view` button toggles views (fade out → `ScrollTrigger.refresh()` → keep place → staggered fade in, `stagger.amount` 0.3s): the centred look becomes the first card and vice versa. `initReveal()` adds ScrollTrigger fade-ups to looks below the fold; they are killed on the first view switch. Each look carries `data-collection`; `setCollectionFilter(name|null)` hides other collections' looks (`hidden`), jumps to the start, re-runs `updateActive()` and fades the remaining looks in; it is ignored mid view-switch. All measuring code uses `getLooks()` (visible looks only)
- `src/js/film.js` — the brand film (`film` in `products.json`: `label`, `title`, `duration`, the keys `video` (720p, mobile) and `videoLarge` (1080p, desktop) in `public/video/<key>.mp4` via `getVideoSrc()`, and `poster` in `public/img/`). The film is silent (exported without an audio track) and not interactive: no player, no play button. `createFilmLook(film)` builds the first homepage look (`.look.look--film`, no `data-collection`, so any collection filter hides it): a `.look__film` (`role="img"`) wrapping a muted, looping, `playsinline` `.look__video`; an IntersectionObserver plays it only while on screen, and it stays paused under reduced motion and in a hidden tab. `runFilmIntro()` is the first screen: it waits for the video (`canplay`, up to 6s), moves the same `<video>` element into a fixed `.loader__film` stage inside `.loader`, sized by `getScreenFit()` to the largest rect of the video's own aspect that fits the viewport (full height and centred on desktop, never cropped), plays it from 0 for `introHold` (5s), then animates the stage's rect onto the film frame while the loader background fades (same technique as the loader's expand), moves the video back into its frame still playing and removes the loader. It resolves `false` without playing (no film in data, reduced motion, video not ready in time), and `app.js` then falls back to `runLoader(sources)`, which lands on the first `.look__img` or `.look__video` (using the video's `poster`)
- `src/js/collectionMenu.js` — the Collection screen: any `[data-collection-menu]` element (header Collection button, mobile-menu item) opens a full-screen `.collections` overlay (`--z-collections` 215, `body.collections-open` scroll lock, `data-lenis-prevent`). Lists "All pieces" plus each `product.collection` in data order with a zero-padded piece count, in large Anton type (stone-300, current/hover stone-900, current count terracotta); hovering or focusing an entry cross-fades the right-hand preview frame to that collection's first image (preview hidden on mobile). Choosing an entry calls `setCollectionFilter()` and renames the header button to the active collection ("Collection" for all). Escape (capture phase) closes, Tab is trapped, focus returns to the trigger (hamburger when opened from the menu)
- `src/js/mobileMenu.js` — mobile-only hamburger drawer: full-screen black menu with items in Anton (`--font-heading`), GSAP fade/slight-rise open and fade-out close (gated by `visibility` so the closed overlay never blocks taps), `prefersReducedMotion` snap; focuses Close on open; `aria-expanded`/`aria-hidden` sync; closes via toggle, Close, item click, or Escape. Hidden on desktop and while `body.focus-active`
- `src/js/sizeGuide.js` — size guide sheet: lazily fetches `/data/size-guide.json` and builds the dialog on first open; any element with a `data-size-guide` attribute opens it (header button, mobile-menu item, product-panel "Size guide" link), and a non-empty value preselects that category (`native`, `agbada`, `sokoto`, `fila` — the Western tops/jeans/belts/accessories charts were removed with the dummy products; their research is still in `docs/research/size-guides.md`). Category + cm/in chips (`aria-pressed`), body-measurement table (stored in cm, converted to inches rounded to 0.25; `{ "max": n }` / `{ "min": n }` render as "Up to n" / "n+", strings pass through unconverted), optional per-category `notes` (label + text, e.g. Tall, Made to measure), per-category how-to-measure list, call-us help row. Desktop: white sheet right-aligned inside `--focus-pad` over the frosted backdrop; mobile: full-screen. Window capture-phase `keydown` handles Escape (stops propagation so focus mode stays open underneath) and a Tab focus trap; focus returns to the trigger (or the hamburger when opened from the menu). `body.size-guide-open` locks scroll; whole root is `data-lenis-prevent`
- `src/js/cart.js` — the cart: `items` (`{ id, size, color, qty }`, one line per product + size + colour) persisted in `localStorage` under `nabl-cart`; prices, names and images are always resolved from `products.json` at render time (items whose product no longer exists are pruned on open). `initCart()` loads the items, sets the header count (total quantity) and opens the drawer from any `[data-cart]` element (the header Cart button); `addToCart(id, size, color)` adds or bumps a line (max 10 per line); `openCart(trigger)` / `closeCart()`. The `.cart` drawer is built lazily on first open and mirrors the size guide: white sheet right-aligned inside `--focus-pad` over the frosted backdrop on desktop (`--cart-width` 420px), full-screen on mobile, `--z-cart` 218, `body.cart-open` scroll lock, `data-lenis-prevent`, capture-phase Escape (focus mode stays open underneath) and Tab trap, focus returns to the trigger. Lines show thumbnail, collection, name, size · colour, a −/+ quantity stepper, Remove and the line price; only the list scrolls, the footer stays pinned. Footer: subtotal (unpriced pieces are left out, shown as "₦n +" with a "quoted when we confirm" note, or "On request" when nothing is priced) and the checkout link "Order on WhatsApp" — a `wa.me/<phone>` deep link (number from `products.json` `phone`) prefilled with the numbered order lines and subtotal — plus a `tel:` fallback. Empty state has a "Continue browsing" button
- `src/js/utils/dom.js` — shared DOM utilities: `isMobile()`, `lockScroll()`, `unlockScroll()`, `formatPrice()`, `prefersReducedMotion()`
- `src/js/utils/data.js` — product data fetching: `fetchProducts()` (fetches `/data/products.json`), `getProductById()`, `getImageSrc(key)` (`/img/<key>.webp`, URL-encoded), `fetchSizeGuide()` (fetches `/data/size-guide.json`)
- `src/js/focus/index.js` — focus mode orchestrator: `openFocus()`, `closeFocus()`, `initFocus()`
- `src/js/focus/state.js` — shared focus state: `isFocusActive`, `isClosing`, `focusData`
- `src/js/focus/overlay.js` — overlay creation and animation
- `src/js/focus/clone.js` — FLIP clone creation and reversal animation (`flipOut`)
- `src/js/focus/gallery.js` — gallery creation from a list of image sources (`createGallery(sources, alt, targetRect)`; slide 1 is the grid hero, extra slides get alt "<name>, view N"; desktop slides use `object-fit: contain` so views with a different aspect aren't cropped), scroll handling (rAF-throttled), `scrollGalleryTo()`. `focus/index.js` builds the sources in `getGallerySources()`: the grid image followed by `product.views`, or `CONFIG.placeholderViews` (4) copies of the grid image when a product has no views
- `src/js/focus/panel.js` — product panel + button creation with dynamic sizes and color swatches from product data; `inStock: false` renders a disabled "Sold out" CTA; mobile `maxH` is visual-viewport based
- `src/js/focus/indicator.js` — scroll indicator with clickable thumbnails, one per gallery source (`createIndicator(sources)`; only rendered when the gallery has 2+ slides)
- `src/js/focus/note.js` — designer's note creation from `product.note` in data (returns `null` when absent), positioning, and animation

## Data Flow

- `data/products.json` — single source of truth for product catalog is `public/data/products.json` (the only tracked copy; fetched at runtime via `fetchProducts()`) — there is NO root `data/` copy, keep them from drifting (do not recreate the duplicate)
- Each product has an `id` (e.g., `"nabl-001"`) and an `imageKey` (e.g., `"image 3"`); `colors` (swatches), `note` (designer's note), `inStock` (sold-out CTA), and `sizeGuide` (size-guide category id; the panel shows a "Size guide" link beside the Size label when the product has more than one size) are all consumed by the panel
- Optional `views`: array of image keys (same format as `imageKey`, files in `public/img/`) shown after the grid hero in the product view, e.g. `"views": ["agbada-seated", "agbada-detail"]`
- Homepage looks are rendered from `products.json` in array order (first product = first look and the loader's landing image); `.look__img` carries `data-product-id`
- `price: null` renders as "Price on request" (`formatPrice()`)
- `getProductById(data, id)` looks up products by ID — no more filename regex parsing
- Orders are placed over WhatsApp: "Add to Cart" adds the selected size and colour to the cart and opens the drawer; its checkout link is a `wa.me` deep link prefilled with the order (see `cart.js`). There is no payment or backend — availability, delivery and payment are confirmed in the chat. The top-level `phone` in `products.json` is the order number; the footer keeps a `tel:` link
- `public/data/size-guide.json` — size guide content: intro, help line, phone, `categories` (each with `fit`, `columns`, `rows` in cm as numbers, `[min, max]` ranges, `{max}`/`{min}` open ranges or plain strings, optional `notes`, and `measure` keys; columns are body measurements unless the label says "garment" — native-wear sources publish finished-garment sizes). Research and sources behind the numbers: `docs/research/size-guides.md` and `howToMeasure` steps
- Contact email `info@houseofnabl.com` in footer
- Share preview: `public/img/share.jpg` (1200×630 JPEG, three hero photos side by side) is the `og:image` / `twitter:image` in `index.html`, referenced by absolute `https://houseofnabl.com` URL (link previews need one); rebuild it when the hero photos change

## Product Photography Pipeline

- Web video is exported with ffmpeg from the raw edit, without audio (`-an`): 1080×1920 (`nabl-film-hd`) and 720×1280 (`nabl-film`), H.264 CRF 26, `-movflags +faststart`; poster is a 720×1280 WebP frame. Raw footage and photo originals must not be committed or left in `public/` for a build (everything in `public/` ships); they live in the git-ignored `raw-media/` folder at the project root
- The homepage shows full photographs with their backdrops (vertical and horizontal views). The catalogue is the six Native 2026 looks from the studio shoot; the old transparent cut-out placeholders (`image N.webp`, Fall/Summer 2025 products) have been removed. Image keys are `<look>-NN` (`ivory-agbada-01` … ): `-01` is the standing full-length hero, the rest are `views`. The source photos are WhatsApp-compressed (854×1280) and some carry the photographer's signature; replace them with originals when available. Names and descriptions were written from the photos and prices are `null` ("Price on request") until the brand supplies them
- Hero image (`imageKey`) should be a standing, full-length shot; seated, close-up and detail shots go in `views`
- Colour-correct each shoot by hand (warm backdrops tint cream fabric)
- If transparent cut-outs are used again: `scripts/normalise_figures.py <in> <out>` (Python 3 + Pillow): trims each transparent PNG/WebP to the figure, scales it to the same height (`--figure-height`, default 0.86 of the canvas), centres it on a shared floor line (`--floor` 0.95), adds the same soft ground shadow (`--no-shadow` to skip) and writes 600×800 WebP (`--width`/`--height`). Width-limited figures (very wide poses) are reported. Files without transparency are skipped

## Code Style Guidelines

### Imports
- Default imports for libraries: `import gsap from 'gsap'`, `import Lenis from 'lenis'`
- Named imports for subpath/local: `import { ScrollTrigger } from 'gsap/ScrollTrigger'`
- Named imports for local modules: `import { initCollection } from './collection.js'`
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
- CSS classes: BEM (`look__img`, `look__meta`, `header__view`, `hero__focus-panel-btn`)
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
1. Triggered by a click on any `.look__img` (either view); kill tweens on the clicked image, focus it (`tabIndex = -1` so cleanup can restore focus)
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

### Header During Focus Mode
- Header becomes `position: fixed; z-index: 200` with transparent background
- Shows "Close" button (replaces logo), Collection, Cart counter; the view toggle is hidden
- Close button is a `<button type="button">` element with underline text

### Cart
- All cart state and UI live in `src/js/cart.js`; the panel CTA calls `addToCart(product.id, size, colour)` with the panel's selected options, then `openCart(btn)`
- Header `.header__cart` is a `<button data-cart>` reading "Cart (n)" where n is the total quantity
- The cart persists across focus sessions and page reloads (`localStorage`)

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
- `isMobile()` helper checks `window.innerWidth < 769`
- Header (sticky, `--z-header`): logo left; right side holds the view toggle (`.header__view`, terracotta icon), Collection, Cart, and the hamburger on mobile
- ≤ 768px: vertical frames are full column width at 3:4 and scale from 0.86 to 1 when active, with meta under each frame (looks are capped at `calc(72vh * 0.75)` wide so a frame never outgrows a tablet viewport); horizontal cards are 58vh tall; Collection is hidden from the header; footer reduced to the contact column — Collection/Size Guide/Terms/Shipping live in the full-page black hamburger menu
- Desktop footer right column holds Size Guide (button with `data-size-guide`), Terms, Shipping
- `(hover: hover) and (pointer: fine)` gates the horizontal hover-to-reveal meta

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
- Homepage classes: `.loader*`, `.collection[data-view]`, `.collection__looks`, `.look` (`.is-active`), `.look__frame`, `.look__img`, `.look__meta` (`__collection`, `__name`, `__price`); tokens `--look-height`, `--look-strip-height`. Active-frame emphasis is a transform (`scale`) on `.look__frame`; nothing in the column animates layout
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
- `--z-header` 50 (sticky header), `--z-overlay` 100 (overlay), `--z-content` 101 (content wrapper + gallery), `--z-clone` 102, `--z-panel` 102, `--z-note` 102, `--z-indicator` 103, `--z-header-focus` 200 (fixed header in focus mode), `--z-menu` 210 (mobile menu), `--z-collections` 215 (Collection screen), `--z-cart` 218 (cart drawer), `--z-size-guide` 220 (size guide, above focus mode and the menu), `--z-loader` 300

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
