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

Vanilla JS e-commerce gallery site. Vite builds four pages at root (`build.rollupOptions.input` in `vite.config.js`): `index.html` (entry `/src/js/app.js`) and `collection.html`, `terms.html`, `shipping.html` (entry `/src/js/page.js`). The header, mobile menu and footer markup is repeated in all four files, so change them together. Styles: `/src/css/styles.css`. Two runtime deps: GSAP 3.15 (animations), Lenis 1.3.23 (smooth scroll). Body font: Roboto. Heading font: Anton (About, studio and the collection title: Fraunces, always with -0.03em letter-spacing). Note font: Motterdam. No framework (React/Vue/etc.).

## File Structure

```
index.html
collection.html
terms.html
shipping.html
src/
  css/styles.css
  js/
    app.js
    smoothScroll.js
    loader.js
    collection.js
    nav.js
    mobileMenu.js
    sizeGuide.js
    cart.js
    film.js
    music.js
    hero.js
    about.js
    studio.js
    custom.js
    page.js
    pieces.js
    measure/
      index.js
      stage.js
      figure.js
      measures.js
    fabricHover.js
    utils/
      dom.js
      haptics.js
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

- `src/js/app.js` — init orchestrator (runs on DOMContentLoaded): smooth scroll, haptics, mobile menu, size guide, cart, focus mode, navigation, then `await initCollection()` → `await runLoader(sources)` → `initReveal()` → `initFabricHover()`
- `src/js/smoothScroll.js` — Lenis smooth scroll setup with ScrollTrigger registration; `jumpTo(y)` jumps instantly (calls `lenis.resize()` first because Lenis caches the page height, which changes when the view switches)
- `src/js/loader.js` — the preloader, the same on mobile and desktop: `.loader` in `index.html` holds only `.loader__brand` ("House of Nabl" in the cursive Motterdam font, `--font-note`, hidden by CSS until JS fades it in so the fallback font never flashes). The text is three `.loader__word` spans, each clipped by `clip-path: inset(0 calc(100% - var(--written)) 0 0)`. `runLoader(sources)` waits for the font (up to 1.5s), then `writeWords()` runs a GSAP timeline that raises each word's `--written` from 0% to 100% in turn (0.19s per letter, a short pause between words) so the name appears to be handwritten left to right; meanwhile it preloads the first 4 hero images (min 3.6s on screen, max wait 6s), then removes `body.is-loading`, jumps to the top and fades the whole loader out into the page. There is no video intro, counter or image flashing any more. Reduced motion: text shown at once, quick fade
- `src/js/collection.js` — the homepage. `initCollection()` renders one `.look` per product (`.look__img` with `data-product-id` + `.look__meta`: name, price) into `.collection__looks` and returns hero sources for the loader. The view is fixed by screen size and there is no toggle: desktop (≥ 769px) is horizontal, phones are vertical (`getScreenView()`); `setView()` applies it at init and `syncViewToScreen()` re-applies it on resize when the breakpoint is crossed. `<body>` carries `.bg-grid-dots` over stone-100 (the product view's background) and the header has no background of its own, so the grid — or, on mobile, the full-screen film — shows through it. Two views on `.collection[data-view]`: **vertical** (mobile default, after serenacongiu.com — one centred column of identical `.look__frame`s, 3:4 at `--look-height` on desktop and full column width on mobile, 32px gaps, `object-fit: cover` images. The frame nearest the viewport centre is the active one: `updateActive()` (rAF-throttled on scroll/resize, reads all rects then writes) scales the whole frame — photo and frame together, never a width change or inner zoom — from 0.8 (mobile 0.86) up to 1 with a smoothstep over 0.9 frame heights, adds `.is-active`, and fades its meta in on desktop. Meta sits to the active frame's lower right on desktop and under every frame on mobile) and **horizontal** (after markclennon.com — one row scrolling sideways at `--look-strip-height`, meta overlaid on the bottom of the photo over a dark gradient scrim (light text, `pointer-events: none` so clicks reach the image), shown on hover/focus with GSAP on fine pointers, always shown on touch; vertical wheel is mapped to `scrollLeft`; the track gets `data-lenis-prevent` only in this view).  On mobile the meta under each frame is translated by the frame's scale offset (`updateActive()` sets `meta.style.transform`) so the text stays attached to the photo's lower-left corner while the frame shrinks and grows; its width is set to the scaled frame width so the shifted text never pokes past the right edge (that caused sideways page scroll once), and `body` has `overflow-x: clip` as a backstop (`clip`, not `hidden`, so the sticky header and film runway keep working). On touch devices in the horizontal view, `initSwipeSound()` plays `haptic('swipe')` each time a different look becomes the leading card. `initReveal()` adds ScrollTrigger fade-ups to looks below the fold; they are killed when the view changes. Only the `featured` collection from `products.json` ("New collection") is rendered here; everything else is on the collection page. `placeTitle()` keeps `.collection__title` (Fraunces) above the strip on desktop and before the first product look (after the film and About) on phones
- `src/js/hero.js` — the desktop-only split hero (`.hero-split`, first section in `<main>`, `display: none` on phones, where the film runway stays the hero). `initHero()` builds it once on a desktop-width screen from `hero` in `products.json`: two photos (`hero.left` / `hero.right`, each `{ image, alt }`) side by side, edge to edge with no gap or padding, filling the whole viewport (`100svh`, pulled up under the transparent header with a negative `margin-top`). Over the seam, sized to fit between the two faces, sits `.hero-split__brand`: the wordmark (no tagline) with the `hero.cta` button ("Browse collection") under it. The right panel is a link with no text on the photo; both it and the CTA go to `collection.html`. `initHero()` returns the two image URLs so the loader preloads them first; `revealHero()` (after the loader) settles the photos from 1.08 to 1 scale and fades the logo in. The film is not shown on desktop: `.look--film` is `display: none` in the horizontal view
- `src/js/about.js` — the About section (`.about`, static copy in `index.html`, taken from the brand's own About Us card). Its headings, lead and numbers use Fraunces (`--font-serif`, only used here, in the studio section and on the collection title, always at `letter-spacing: -0.03em`; the rest of the site keeps Anton) and small text stays Roboto. The background is `.about__photo` (`about-burgundy.webp`) under a dark scrim, positioned so the gold NABL tag in the photo always lands in the gap (`--about-tag-space`) between the eyebrow and the lead; there is no logo or tagline. On desktop it sits between the hero and the collection; on phones `place()` moves the node into `.collection__looks` right after the film look (full-bleed via negative margins) (then calls `syncFilmRunway()`, because the move shifts the film's position). `[data-reveal]` children fade up once via an IntersectionObserver. `syncHeaderInk()` adds `.header.is-on-dark` while this section, the desktop hero or the phone film is under the transparent header, which turns the logo, buttons and hamburger light (`--header-ink`)
- `terms.html`, `shipping.html` — drafts written by us from known facts, not approved by the brand: static copy in `.info`, a visible `.info__draft` note and a `noindex` tag. Remove both when the owner supplies the final text
- `src/js/page.js` + `src/js/pieces.js` — the collection page (`collection.html`, no preloader; `page.js` is the shared entry of every page except the homepage). `.back-link` above the title of each inner page goes to `./#home`, which skips the preloader. The collection name shows under a piece only in All pieces (`.is-single` hides it). `initPieces()` renders the tabs (`.pieces__tab` links: featured collection, All pieces, then other collections) and a grid of every product (4 columns at 1440px, 2 on phones); `show(name)` sets the title and hides other collections. The view comes from the URL through `getShownCollection()` (`collection.html` = featured, `?show=all`, `?show=<collection>`) and links are built with `getCollectionUrl()`, both in `utils/data.js`; tabs use `pushState`. Photos carry `.look__img`, so product view and fabric hover work as on the homepage
- `src/js/studio.js` — "The Lookbook" section (`.studio` in code; it was called "From the studio", after the collection; title in `studio.title` in `products.json`, Fraunces). `initStudio()` picks five random products from the `featured` collection and two older ones (`CONFIG.newCount` / `oldCount`), one random `views` photo from each, shuffled together on every page load, and lays them out as a staggered collage (12-column grid with per-slot spans on desktop, two rows of three and four with wide gaps; one full-width photo then two staggered columns on phones) with the outfit name as caption. Its head row has the title on the left and a dark "Browse collection" button (`studio.cta`) to the collection page on the right (full width under the title on phones). On phones the large first photo is always `studio.mobileFirst` (an image key from a product's `views`); its outfit is left out of the random picks. Items fade up via an IntersectionObserver. Photos are `.look__img` with `data-product-id`, so a click opens the product view
- `src/js/custom.js` — the custom clothing request section (`.custom`, last section on the homepage; copy, photo key and outfit `types` in `custom` in `products.json`). Photo on the left and form on the right on desktop, stacked on phones. The form has outfit type radios (`types`: `{ name, sizeGuide, isOther }`; "Another style" shows a required field to name it), description, name and optional date. The button is disabled until the required fields are filled and `.custom__hint` names what is missing (`custom.missing`). It reads `custom.cta` ("Input measurements") and, once the fields are valid, opens the measurement step with `openMeasure()`; after that a "Measurements added / Change" row appears and the button becomes `custom.sendCta` ("Send request on WhatsApp"), which opens a `wa.me/<phone>` link prefilled by `buildMessage()` with the measurements. Never give a form field the name `style`: it shadows `form.style` and breaks GSAP. "Open the measurement guide" opens the guide through `data-size-guide`
- Logo: `.logo` is a `currentColor` box masked by `public/img/nabl-wordmark.png` (`.logo--full` uses `nabl-logo.png`, with the tagline), both alpha masks traced from the WhatsApp JPEG the owner sent — replace with a vector original when available. The wordmark is used in the header, hero and footer; `.logo--full` is currently unused. On desktop the page now scrolls vertically (hero → About → New collection strip → studio → footer); the strip only turns the wheel sideways while it is fully on screen and not at the end being scrolled towards (`canScrollSideways()`), and it no longer carries `data-lenis-prevent`
- `src/js/music.js` — background music for the whole site. `initMusic()` does nothing unless `products.json` has a top-level `music: { "track": "<key>", "volume": 0.13, "rise": 14 }` (file at `public/audio/<key>.mp3` via `getAudioSrc()`; currently `nabl-theme`: the first 4 minutes of the track the owner supplied, re-encoded with ffmpeg to 96 kbps with a 5s fade-out so the loop is gentle; the 39 MB original is in the git-ignored `raw-media/MP3/`. It is a commercial King Sunny Adé recording with no licence on file, the file is already on `main` and the owner chose to leave it there; confirm the rights before the site goes live). The looping `Audio` tries to start as soon as the site loads (so a reload starts the song from the beginning); where the browser blocks sound before a gesture, the same `play()` runs again on the visitor's first tap or key press. It starts at volume 0.03 and GSAP raises it to `volume` (low-medium) over `rise` seconds. It fades out and pauses when the tab is hidden or the header sound button is muted (`isSoundOn()` + the `nabl-sound` window event from `haptics.js`) and fades back in after. A missing or broken file disables it silently
- `src/js/fabricHover.js` — fabric ripple on hover for homepage photos (fine pointers only, off under reduced motion; no library). `initFabricHover()` (called last in `app.js`) delegates `pointerover/move/out` on `.collection__looks`: hovering a `.look__img` appends one shared WebGL `<canvas class="look__fabric">` (absolute, `pointer-events: none`) to that image's `.look__frame`, textured with the image itself (textures cached per `<img>`), and a fragment shader presses the picture in under the eased pointer and sends ring-shaped folds out from it with light/dark fold shading; faster pointer movement raises `uEnergy`. `strength` eases in on enter and out on leave, then the canvas is removed and the `gsap.ticker` callback stops. `pointerdown`, track scroll and resize release it at once so focus mode's FLIP never sees the canvas. Tuning lives in the `FRAGMENT` constants and `CONFIG`. This is the one place the homepage draws with WebGL; a missing or lost context just disables the effect
- `src/js/film.js` — the brand film (`film` in `products.json`: `label`, `title`, `duration`, the keys `video` (720p, mobile) and `videoLarge` (1080p, desktop) in `public/video/<key>.mp4` via `getVideoSrc()`, and `poster` in `public/img/`). The film is silent (exported without an audio track) and not interactive: no player, no play button. `createFilmLook(film)` builds the first homepage look (`.look.look--film`, no `data-collection`, so any collection filter hides it; it has no `.look__meta` — only the video shows, so code touching a look's meta must guard for `null`; in the horizontal view its frame is fixed at 9:16 so it keeps a measurable width while the video is away in the intro): a `.look__film` (`role="img"`) wrapping a muted, looping, `playsinline` `.look__video`; an IntersectionObserver plays it only while on screen, and it stays paused under reduced motion and in a hidden tab. On mobile in the vertical view the film look is a scroll-driven "runway" (`syncFilmRunway()`, rAF-throttled on scroll/resize, also called by `collection.js` on view and filter changes): `.look--film.is-runway` keeps its frame `position: sticky` under the header while an `::after` spacer of `--film-runway` (0.6 × viewport height, or more if the card is short) scrolls by, and `.look__film` is absolutely positioned with inline `left/top/width/height` interpolated (smoothstep of `scrollY / runway`) from the whole viewport — behind the white navbar — down to the frame. A `.look__scroll-hint` inside the host ("Scroll" plus a bobbing arrow over a bottom scrim; shown only in the runway) tells visitors to scroll and fades out over the first fifth of the runway (`hintFade`). So the video opens full screen and the user's own scroll shrinks it into its card; `updateActive()` leaves runway frames unscaled. There is no film intro: the preloader is text only (`loader.js`) and the film simply plays in its look
- `src/js/nav.js` — site navigation, the same on every page: Shop (`collection.html?show=all`), Custom, Measurement guide (`data-size-guide`), About us and Contact (the footer, `id="contact"`), as `.header__nav` links on desktop (hidden in focus mode and on phones) and `.mobile-menu__item` links in the hamburger menu, with Terms of service and Shipping policy as `.mobile-menu__item--small`. Links with `data-section` scroll smoothly when that section is on the page (`scrollToElement()` in `smoothScroll.js`) and otherwise load the homepage with a hash; `getHashTarget()` makes `runLoader()` skip the preloader and land on that section. The full-screen Collection screen was removed at the owner's request
- `src/js/mobileMenu.js` — mobile-only hamburger drawer: full-screen black menu with items in Anton (`--font-heading`), GSAP fade/slight-rise open and fade-out close (gated by `visibility` so the closed overlay never blocks taps), `prefersReducedMotion` snap; focuses Back on open; `aria-expanded`/`aria-hidden` sync; closes via toggle, Back, item click, or Escape. Hidden on desktop and while `body.focus-active`
- `src/js/sizeGuide.js` — the measurement guide sheet (always called "Measurement guide" on the site; code names keep `size-guide`), made-to-measure (the owner asked for it to follow the brand's three measuring drawings; the old S/M/L charts and cm/in toggle are gone, their research is still in `docs/research/size-guides.md`). Lazily fetches `/data/size-guide.json` and builds the dialog on first open; any `[data-size-guide]` element opens it, and a non-empty value picks the starting view through `shortcuts` (product categories `native`/`agbada`/`fila` → `front`, `sokoto` → `legs`). Front / Back / Legs chips (`aria-pressed`) swap the drawing (`size-figure-<view>.webp`, labels baked in, short fade) and the "What to measure" list for that view; below are a tips note, a "Send measurements on WhatsApp" link (`wa.me/<phone>` prefilled with all 15 measurement names left blank) and the call-us row. Desktop: white sheet right-aligned inside `--focus-pad` over the frosted backdrop; mobile: full-screen. Window capture-phase `keydown` handles Escape (stops propagation so focus mode stays open underneath) and a Tab focus trap; focus returns to the trigger (or the hamburger when opened from the menu). `body.size-guide-open` locks scroll; whole root is `data-lenis-prevent`
- `src/js/measure/` — the measurement step (every piece is custom made; there are no sizes, and `products.json` has no `sizes`). `openMeasure({ product, measurements, doneLabel, trigger, onDone })` opens a full-screen dialog (`--z-measure` 219, `body.measure-open`): figure on the left and fields on the right on desktop; on phones the figure is above one field at a time, and the dialog is fitted to `visualViewport` so it stays above the keyboard. `session.activeId` is the field in use (`null` = whole-body overview); the one main button runs Start / Next / See all measurements / `doneLabel`, which appears only when every measurement is in; it is disabled while the open field is empty or out of range, and the range message appears one second after typing stops. The help text is `form.intro` / `introTouch` / `review` in `size-guide.json`. `figure.js` holds the vector body (half outline points in `PARTS`, traced from the orange silhouette the owner sent and mirrored, shown on the site's light background because the owner asked for its black background to be removed; the owner wants only measurement lines on it: no guide lines, joints or corner frame; leader lines are grey and the stage has `.bg-grid-dots` like the homepage) and reshapes it to the entered numbers: `getShape(values)` turns each measurement into a width factor against `REFERENCE` (outseam changes leg length; parts not entered yet follow the average build; neighbouring parts are blended so odd combinations stay smooth), and `drawFigure()` redraws the paths and returns the label anchors and zoom boxes, which move with the body. The head, wrist and hands barely change, and shorts/inseam do not affect the shape. It is a front-view guide, not to scale. `stage.js` animates a camera object with GSAP and redraws the SVG `viewBox`, HTML labels and leader lines each frame, so zooming stays sharp. `measures.js` has unit conversion, range checks and `localStorage` (`nabl-measurements`, reused for the next outfit). Values are always kept in cm; `unit` (`cm` / `in`) only affects display. Which measurements an outfit needs comes from `garments` in `size-guide.json`, keyed by the product's `sizeGuide`; `min` / `max` per measurement are in cm and were chosen by us, not the brand
- `src/js/cart.js` — the cart: `items` (`{ id, color, qty, measurements: { unit, values } }`, one line per product + colour + measurements; saved items without measurements are dropped) persisted in `localStorage` under `nabl-cart`; prices, names and images are always resolved from `products.json` at render time (items whose product no longer exists are pruned on open). `initCart()` loads the items, sets the header count (total quantity) and opens the drawer from any `[data-cart]` element (the header Cart button); `addToCart(id, color, measurements)` adds or bumps a line (max 10 per line); `openCart(trigger)` / `closeCart()`. The `.cart` drawer is built lazily on first open and mirrors the size guide: white sheet right-aligned inside `--focus-pad` over the frosted backdrop on desktop (`--cart-width` 420px), full-screen on mobile, `--z-cart` 218, `body.cart-open` scroll lock, `data-lenis-prevent`, capture-phase Escape (focus mode stays open underneath) and Tab trap, focus returns to the trigger. Lines show thumbnail, collection, name, colour, a "Your measurements" button that reopens the measurement step to edit that line, a −/+ quantity stepper, Remove and the line price; only the list scrolls, the footer stays pinned. Footer: subtotal (unpriced pieces are left out, shown as "₦n +" with a "quoted when we confirm" note, and the whole subtotal row is hidden when nothing is priced) and the checkout link "Place my order on WhatsApp" — a `wa.me/<phone>` deep link (number from `products.json` `phone`) prefilled by `buildOrderMessage()` with each outfit (name, colour, quantity), subtotal, the measurements (listed once when all lines share them) and a closing request for the invoice — plus a `tel:` fallback. Empty state has a "Continue browsing" button
- `src/js/utils/haptics.js` — tap feedback, sound plus vibration: `haptic('light' | 'success' | 'swipe')` (`swipe` is a short filtered-noise swoosh, also fired by the mobile product gallery in `focus/gallery.js` when the visible slide changes) plays a short synthesised Web Audio sound (a soft tick, or two rising notes for `success`; no audio files, `CONFIG.volume` 0.16) unless muted, and vibrates. Sound is on by default; the header `.header__sound` speaker button (`aria-pressed`, `data-sound="on|off"`) mutes it and the choice is kept in `localStorage` under `nabl-sound`. Vibration uses `navigator.vibrate` (Android) and, where that is missing on a touch device, toggles a throwaway `<input type="checkbox" switch>` through its label (the iOS 17.4+ Safari switch haptic; a no-op elsewhere). `initHaptics()` adds one capture-phase `click` listener that fires a light tap on any button, link, look image or gallery image; elements with `data-haptic-own` (the Add to Cart button) fire their own
- `src/js/utils/dom.js` — shared DOM utilities: `isMobile()`, `lockScroll()`, `unlockScroll()`, `formatPrice()`, `prefersReducedMotion()`
- `src/js/utils/data.js` — product data fetching: `fetchProducts()` (fetches `/data/products.json`), `getProductById()`, `getImageSrc(key)` (`/img/<key>.webp`, URL-encoded), `fetchSizeGuide()` (fetches `/data/size-guide.json`)
- `src/js/focus/index.js` — focus mode orchestrator: `openFocus()`, `closeFocus()`, `initFocus()`
- `src/js/focus/state.js` — shared focus state: `isFocusActive`, `isClosing`, `focusData`
- `src/js/focus/overlay.js` — overlay creation and animation
- `src/js/focus/clone.js` — FLIP clone creation and reversal animation (`flipOut`)
- `src/js/focus/gallery.js` — gallery creation from a list of image sources (`createGallery(sources, alt, targetRect)`; slide 1 is the grid hero, extra slides get alt "<name>, view N"; desktop slides use `object-fit: contain` so views with a different aspect aren't cropped), scroll handling (rAF-throttled), `scrollGalleryTo()`. `focus/index.js` builds the sources in `getGallerySources()`: the clicked image, then the product cover and `product.views` without repeats, or `CONFIG.placeholderViews` (4) copies of the grid image when a product has no views
- `src/js/focus/panel.js` — product panel + button creation with color swatches from product data; `inStock: false` renders a disabled "Sold out" CTA; mobile `maxH` is visual-viewport based
- `src/js/focus/indicator.js` — scroll indicator with clickable thumbnails, one per gallery source (`createIndicator(sources)`; only rendered when the gallery has 2+ slides)
- `src/js/focus/note.js` — designer's note creation from `product.note` in data (returns `null` when absent), positioning, and animation

## Data Flow

- `data/products.json` — single source of truth for product catalog is `public/data/products.json` (the only tracked copy; fetched at runtime via `fetchProducts()`) — there is NO root `data/` copy, keep them from drifting (do not recreate the duplicate)
- Each product has an `id` (e.g., `"nabl-001"`) and an `imageKey` (e.g., `"image 3"`); `colors` (swatches), `note` (designer's note), `inStock` (sold-out CTA), and `sizeGuide` (garment id that picks the measurements in `size-guide.json`) are all consumed by the panel
- Optional `views`: array of image keys (same format as `imageKey`, files in `public/img/`) shown after the grid hero in the product view, e.g. `"views": ["agbada-seated", "agbada-detail"]`
- Homepage looks are rendered from `products.json` in array order (first product = first look and the loader's landing image); `.look__img` carries `data-product-id`
- `price: null` shows no price at all (`formatPrice()` returns an empty string): the homepage meta has no price line, the CTA has no price, cart lines have no price and the cart's subtotal row is hidden until something is priced
- `getProductById(data, id)` looks up products by ID — no more filename regex parsing
- Orders are placed over WhatsApp: "Add your measurements" opens the measurement step, whose last button adds the outfit, colour and measurements to the cart without opening the drawer: the button reads "Added to cart" on a terracotta background for 5 s (`ADDED_HOLD`) with a `success` haptic; the header Cart button also reads "Added to cart" (`.is-added`, terracotta, set by `addToCart()` via `showAdded()` in `cart.js`) for the same 5 s, then returns to "Cart (n)" with the new count. The drawer opens from the header Cart button; its checkout link is a `wa.me` deep link prefilled with the order (see `cart.js`). There is no payment or backend — availability, delivery and payment are confirmed in the chat. The top-level `phone` in `products.json` is the order number; the footer keeps a `tel:` link
- `public/data/size-guide.json` — size guide content: `intro`, `tips`, `help`, `phone`/`phoneLabel`, `shortcuts` (product size-guide id → view id) and `views` (each `id`, `label`, `image`, `alt`, and `measure`: the measurement names on that drawing with a one-line how-to written by us, not supplied by the brand)
- Contact email `info@houseofnabl.com` in footer
- Share preview: `public/img/share.jpg` (1200×630 JPEG, three hero photos side by side) is the `og:image` / `twitter:image` in `index.html`, referenced by absolute `https://houseofnabl.com` URL (link previews need one); rebuild it when the hero photos change

## Product Photography Pipeline

- Web video is exported with ffmpeg from the raw edit, without audio (`-an`): 1080×1920 (`nabl-film-hd`) and 720×1280 (`nabl-film`), H.264 CRF 26, `-movflags +faststart`; poster is a 720×1280 WebP frame. Raw footage and photo originals must not be committed or left in `public/` for a build (everything in `public/` ships); they live in the git-ignored `raw-media/` folder at the project root
- The homepage shows full photographs with their backdrops (vertical and horizontal views). The catalogue is 13 looks: seven in "New collection" (`nabl-021`–`027`, exported at 1080px wide from `raw-media/studio-photos/`, shown by default) and six older looks with no `collection` field (the owner removed the "Native 2026" name; they appear only under All pieces and in the studio section, with no collection label); the old transparent cut-out placeholders (`image N.webp`, Fall/Summer 2025 products) have been removed. Image keys are `<look>-NN` (`ivory-agbada-01` … ): `-01` is the standing full-length hero, the rest are `views`. The source photos are WhatsApp-compressed (854×1280) and some carry the photographer's signature; replace them with originals when available. Names and descriptions were written from the photos and prices are `null` (no price shown) until the brand supplies them
- The New collection covers (`imageKey` of `nabl-021`–`027`, except the charcoal `nabl-023`) were chosen by the owner and are not the `-01` files; do not swap them back. For other products the hero image (`imageKey`) should be a standing, full-length shot; seated, close-up and detail shots go in `views`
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
- CSS classes: BEM (`look__img`, `look__meta`, `header__sound`, `hero__focus-panel-btn`)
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
- Desktop (vertical list): each image is scaled like the homepage's active frame — 0.8 up to 1 with a smoothstep over 0.9 image heights, measured from the scroll position where that image rests centred (clamped to the scroll range, so the first image is at scale 1 when the gallery opens and matches the FLIP clone). No blur or dimming. The image nearest its rest position is the active one
- Mobile (sideways snap carousel): no scaling; the active index is `scrollLeft / clientWidth`
- Updates indicator's active thumbnail and counter

### Scroll Indicator
- Desktop: absolute left, bottom-aligned, frosted glass pill (blur 12px, 70% white)
- Mobile: a white 40px bar in the scroll sheet's flow, directly under the gallery and above the panel title (thumbnails pushed right); `scrollGalleryTo()` scrolls sideways there; it fades out on close
- Shows "Scroll" label, counter (01/04), and 4 image thumbnails
- Only rendered when a product gallery has 2+ slides (`viewCount > 1`); single-image products show no indicator/counter
- Thumbnails are real `<button type="button">` elements; the active one carries `aria-current="true"`
- Active thumbnail has thin black outline; inactive ones at 30% opacity
- Clicking a thumbnail scrolls the gallery to that image (via shared `scrollGalleryTo()`)
- Has `pointer-events: auto` (parent content wrapper is `pointer-events: none`)

### Panel
- 332px wide, right-aligned, bottom-aligned on desktop
- Contains: collection name (uppercase, 14px, stone-600), product name (25px Anton), description, color swatches (dynamic from `product.colors`), a three-step "How to order", delivery info, CTA button ("Add your measurements")
- Panel slides up from below (translateY drawer animation)
- On mobile: details are a vertically scrollable sheet — full-width `object-fit: cover` image filling the gallery box (no background shows around it), the card below it peeks `--focus-peek` (96px) at the fold, and the CTA sits at the card's end, reached by scrolling. Only desktop fits all information in the viewport
- Out-of-stock products (`inStock: false`) render a disabled "Sold out" CTA (`.is-sold-out`, `aria-disabled`)
- There is no size selection: the CTA reads "Add your measurements" and opens the measurement step
- Colour choice: every outfit offers at most five swatches (`MAX_COLOURS` in `panel.js`; the owner asked for 3–5): its own colour first (`product.colors`, selected by default), then the shared five-colour `palette` in `products.json`; plus "Another colour", which opens a text field (40 characters; the CTA is disabled while it is empty). Typed colours are free text, so pass them through `escapeHtml()` (`utils/dom.js`) before `innerHTML`; the order message marks them "(custom colour)". Swatches are `<button type="button">` with `aria-pressed`, `.selected` and `aria-label` = colour name; the label names the choice and says which colour the photos show when it differs. The palette was chosen from the photographed outfits, not supplied by the brand
- Desktop `.hero__focus-panel-wrapper` is capped at `calc(100vh - 2 * var(--focus-pad))` with `overflow-y: auto`
- Mobile scroll sheet: `.hero__focus-content` becomes the scroller (`overflow-y: auto`, `pointer-events: auto`, `padding-top: var(--header-height)`, `data-lenis-prevent`); `.hero__focus-gallery--mobile` is `calc(100dvh - var(--header-height) - var(--focus-peek))` tall with `object-fit: cover` images; the FLIP clone lands on the gallery box (`computeMobileTarget()`) by animating `x`/`y`/`width`/`height` (not scale, so its `cover` crop morphs without stretching), and `flipOut()` takes the starting size back as its fourth argument

### Header During Focus Mode
- Header becomes `position: fixed; z-index: 200` with transparent background
- Shows "Back" button (replaces logo), sound button, Cart counter
- Back button is a `<button type="button">` element with underline text

### Cart
- All cart state and UI live in `src/js/cart.js`; the panel CTA calls `openMeasure()`, whose `onDone` calls `addToCart(product.id, colour, measurements)` and shows its "Added to cart" state (`.is-added`); it does not open the drawer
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
- Header (sticky, `--z-header`): logo left; right side holds the navigation links, the sound button (`.header__sound`), Cart, and the hamburger on mobile
- ≤ 768px: vertical frames are full column width at 3:4 and scale from 0.86 to 1 when active, with meta under each frame (looks are capped at `calc(72vh * 0.75)` wide so a frame never outgrows a tablet viewport); the navigation links are hidden from the header; footer reduced to the contact column — the site links, Terms and Shipping live in the full-page black hamburger menu
- Desktop footer right column holds Measurement guide (button with `data-size-guide`) and links to `terms.html` and `shipping.html`
- Every dismiss control reads "Back", never "Close"
- The header is solid on inner pages, over the phone product view, and on the homepage once About has scrolled past (`.header.is-solid`, set in `about.js`), so its text never sits on photos
- `(hover: hover) and (pointer: fine)` gates the horizontal hover-to-reveal meta

## CSS Conventions
- Plain CSS (no preprocessor)
- CSS custom properties in `:root` for all design tokens (color, font, spacing, typography scale)
- Stone palette: 900 (darkest) through 50 (lightest)
- Z-index scale: `--z-overlay` (100) through `--z-header-focus` (200)
- Focus mode tokens: `--focus-pad`, `--focus-gallery-width`, `--focus-panel-width`
- `@font-face` for Freestyle Script and Motterdam (self-hosted in `/public/font/`)
- Google Fonts loaded via `<link>` in `index.html` head (Anton + Roboto + Fraunces)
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
- Roboto: body, buttons, inputs, microcopy, navigation, links, collection labels (14px uppercase)
- Motterdam: designer's note only
- Size tokens: `--font-size-body` 1rem, `--font-size-small` 0.9375rem, `--font-size-caption` 0.875rem. Many visitors are older: no text below 14px (only the drawing labels on phones are 12px) and small text is stone-600 or darker
- `--font-size-title` is the shared section title size (New collection, studio, custom): `clamp(44px, 5vw, 84px)`, on phones `clamp(32px, 9.6vw, 56px)`. Phone sizes live together at the end of the `max-width: 768px` block: headings scale with `vw`. Add new phone sizes there
- Heads-up: the legacy design-system doc specified a 21px base type scale; the code uses 16px (1rem). The code is authoritative.

### Spacing scale (px)
- `--space-sm` 0.5rem (8px), `--space-md` 1rem (16px), `--space-lg` 2rem (32px), `--space-xl` 3rem (48px)

### Z-index scale
- `--z-header` 50 (sticky header), `--z-overlay` 100 (overlay), `--z-content` 101 (content wrapper + gallery), `--z-panel` 102, `--z-note` 102, `--z-indicator` 103, `--z-header-focus` 200 (fixed header in focus mode), `--z-menu` 210 (mobile menu), `--z-cart` 218 (cart drawer), `--z-size-guide` 220 (size guide, above focus mode and the menu), `--z-loader` 300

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
