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

Vanilla JS e-commerce gallery site. Vite builds four pages at root (`build.rollupOptions.input` in `vite.config.js`): `index.html` (entry `/src/js/app.js`) and `collection.html`, `terms.html`, `shipping.html` (entry `/src/js/page.js`). The header, mobile menu and footer markup is repeated in all four files, so change them together. Styles: `/src/css/styles.css`. Two runtime deps: GSAP 3.15 (animations), Lenis 1.3.23 (smooth scroll). Body font: Roboto. Heading font: Fraunces, for every heading, always with -0.03em letter-spacing (the owner asked for one heading font; Anton was removed, do not bring it back). Note font: Motterdam. No framework (React/Vue/etc.).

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
    layers.js
    mobileMenu.js
    sizeGuide.js
    cart.js
    addedFlight.js
    film.js
    music.js
    hero.js
    about.js
    studio.js
    reveal.js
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

- `src/js/app.js` — init orchestrator (runs on DOMContentLoaded): smooth scroll, haptics, mobile menu, size guide, cart, focus mode, navigation, then `await initCollection()` → `await runLoader(sources)` → `startReveal()` → `initFabricHover()`
- `src/js/smoothScroll.js` — Lenis smooth scroll setup (`lerp` 0.09, so it can be interrupted at any point; off for the wheel under reduced motion); `scrollToElement()` glides to a section over 1.4s; `jumpTo(y)` jumps instantly (calls `lenis.resize()` first because Lenis caches the page height, which changes when the view switches)
- `src/js/loader.js` — the preloader, the same on mobile and desktop, a vanilla rebuild of the "Stack Loader" (Hyperiux, 21st.dev) the owner chose. `.loader` is empty in `index.html`; `buildStage()` fills it from `intro` in `products.json` (`images`, `open`) and puts the full logo with its tagline (`.logo--full`), black and small (140–180px wide), at the bottom of the screen (the owner found a big one under the stack too much); it leaves as the photos spread. The owner tried words on the left and right and dropped them. `runLoader(sources)` waits for the stack photos and the logo, then `playStack()` runs one GSAP timeline: the stack rises in, photos flip through by `z-index`, fan out into a scaled stack and spread into a vertical line (taller than a desktop screen on purpose). It holds there until the first 4 hero images have loaded (max 6s), then `openDoors()` grows the photos named in `intro.open` into the page: `left` and `right` into the two hero panels on desktop, `film` into the full-screen film on phones. Each is a `.loader__door` holding the real page photo, grown from the thumbnail's rect to the target's, so the short fade in `fadeIntoPage()` shows no jump. The film stays on its poster until the loader is done (`syncPlayback()`). Keep the `open` photos near the middle of `images` so they are on screen when they start, and matched to the hero photos and film poster. About 4s in all; the owner did not want tap to skip. `scrollbar-gutter` keeps the page width the same while scrolling is locked. `intro-01`…`07.webp` are 480px squares, one per New collection outfit. `01` and `02` are cut from the two hero photos (`object-position` 50% 22%, zoomed 1.08 like the hero's starting scale) and `06` from the film poster (50% 8%, as `.loader__door-img`), so they line up exactly when they start to grow; recut them if those photos change. The rest are crops of the covers. It plays once per browser session (`sessionStorage` `nabl-intro-seen`); after that, or when the URL has a section hash, a 0.4s fade is used instead. `/?intro` always plays it, for testing. The homepage logo scrolls to the top. Reduced motion: the spread line is shown still, then a quick fade
- `src/js/collection.js` — the homepage. `initCollection()` renders one `.look` per product (`.look__img` with `data-product-id` + `.look__meta`: the name only; the owner wants no prices in this section) into `.collection__looks` and returns hero sources for the loader. The view is fixed by screen size and there is no toggle: desktop (≥ 769px) is horizontal, phones are vertical (`getScreenView()`); `setView()` applies it at init and `syncViewToScreen()` re-applies it on resize when the breakpoint is crossed. `<body>` is plain `--color-canvas` and the header has no background of its own, so the page — or, on mobile, the full-screen film — shows through it. Two views on `.collection[data-view]`: **vertical** (mobile default, after serenacongiu.com — one centred column of identical `.look__frame`s, 3:4 at `--look-height` on desktop and full column width on mobile, 32px gaps, `object-fit: cover` images. The frame nearest the viewport centre is the active one: `updateActive()` (rAF-throttled on scroll/resize, reads all rects then writes) scales the whole frame — photo and frame together, never a width change or inner zoom — from 0.8 (mobile 0.86) up to 1 with a smoothstep over 0.9 frame heights, adds `.is-active`, and fades its meta in on desktop. Meta sits to the active frame's lower right on desktop and under every frame on mobile) and **horizontal** (after markclennon.com — one row scrolling sideways at `--look-strip-height`, meta overlaid on the bottom of the photo over a dark gradient scrim (light text, `pointer-events: none` so clicks reach the image), always visible, so visitors do not have to hover to read a name; vertical wheel is mapped to `scrollLeft`; the track gets `data-lenis-prevent` only in this view).  On mobile the meta under each frame is translated by the frame's scale offset (`updateActive()` sets `meta.style.transform`) so the text stays attached to the photo's lower-left corner while the frame shrinks and grows; its width is set to the scaled frame width so the shifted text never pokes past the right edge (that caused sideways page scroll once), and `body` has `overflow-x: clip` as a backstop (`clip`, not `hidden`, so the sticky header and film runway keep working). On touch devices in the horizontal view, `initSwipeSound()` plays `haptic('swipe')` each time a different look becomes the leading card. The title and looks use `reveal()`. `slideStrip()` eases the desktop strip towards a running `stripTarget` with GSAP instead of jumping one wheel step at a time; a sideways trackpad swipe or a press stops it. Only the `featured` collection from `products.json` ("New collection") is rendered here; everything else is on the collection page. `placeTitle()` keeps `.collection__title` (Fraunces) above the strip on desktop and before the first product look (after the film and About) on phones
- `src/js/reveal.js` — the one scroll reveal for the whole site; the owner wants it very soft, so change it here and do not add per-section versions. `reveal(targets)` hides elements (opacity 0, 20px lower) and `startReveal()` begins watching them (after the loader on the homepage, at once on other pages) with one IntersectionObserver: each fades in over 1.2s when it comes 8% above the bottom edge (or into the strip from the right), neighbours 0.09s apart, and waits for its photo to load. Scrolling back up fades it out again over 0.6s, unless it holds the focus; content already scrolled past stays visible. Calling `reveal()` again replays it (collection tabs). The footer is never hidden: it is too short to reach the reveal line. ScrollTrigger is not used: the page height changes with the phone film runway and the observer needs no refresh. Reduced motion shows everything at once
- `src/js/hero.js` — the desktop-only split hero (`.hero-split`, first section in `<main>`, `display: none` on phones, where the film runway stays the hero). `initHero()` builds it once on a desktop-width screen from `hero` in `products.json`: two photos (`hero.left` / `hero.right`, each `{ image, alt }`) side by side, edge to edge with no gap or padding, filling the whole viewport (`100svh`, pulled up under the transparent header with a negative `margin-top`). Over the seam, sized to fit between the two faces, sits `.hero-split__brand`: the wordmark (no tagline) with the `hero.cta` button ("Browse collection") under it. The right panel is a link with no text on the photo; both it and the CTA go to `collection.html`. `initHero()` returns the two image URLs so the loader preloads them first; `revealHero()` (after the loader) settles the photos from 1.08 to 1 scale and fades the logo in. The film is not shown on desktop: `.look--film` is `display: none` in the horizontal view
- `src/js/about.js` — the About section (`.about`, static copy in `index.html`, taken from the brand's own About Us card). Its headings, lead and numbers use Fraunces (`--font-serif`) and small text stays Roboto. The background is `.about__photo` (`about-burgundy.webp`) under a dark scrim, positioned so the gold NABL tag in the photo always lands in the gap (`--about-tag-space`) between the eyebrow and the lead; there is no logo or tagline. On desktop it sits between the hero and the collection; on phones `place()` moves the node into `.collection__looks` right after the film look (full-bleed via negative margins) (then calls `syncFilmRunway()`, because the move shifts the film's position). `[data-reveal]` children use `reveal()`. `syncHeaderInk()` adds `.header.is-on-dark` while this section, the desktop hero or the phone film is under the transparent header, which turns the logo, buttons and hamburger light (`--header-ink`)
- `terms.html`, `shipping.html` — static copy in `.info`, confirmed as final by the owner. The returns, client-details and customs sections were adapted from another brand's (OAK Collection) policy cards; do not copy that brand's name or wording
- `src/js/page.js` + `src/js/pieces.js` — the collection page (`collection.html`, no preloader; `page.js` is the shared entry of every page except the homepage). The back arrow (`.back-btn`) just under the header of each inner page goes to the previous page when that was one of ours, otherwise to `./#home` (see `layers.js`). The collection name shows under a piece only in All pieces (`.is-single` hides it). `initPieces()` renders the tabs (`.pieces__tab` links: featured collection, All pieces, then other collections) and a grid of every product (4 columns at 1440px, 2 on phones); `show(name)` sets the title and hides other collections. The view comes from the URL through `getShownCollection()` (`collection.html` = featured, `?show=all`, `?show=<collection>`) and links are built with `getCollectionUrl()`, both in `utils/data.js`; tabs show no counts. Tabs and any other link to the collection page replace the URL through `setPageUrl()`, so the browser's Back always leaves the page for the previous one instead of undoing the last tab. Photos carry `.look__img`, so product view and fabric hover work as on the homepage
- `src/js/studio.js` — "The Lookbook" section (`.studio` in code; it was called "From the studio", after the collection; title in `studio.title` in `products.json`, Fraunces). `initStudio()` picks five random products from the `featured` collection and two older ones (`CONFIG.newCount` / `oldCount`), one random `views` photo from each, shuffled together on every page load, and lays them out as a staggered collage (12-column grid with per-slot spans on desktop, two rows of three and four with wide gaps; one full-width photo then two staggered columns on phones) with the outfit name and starting price as caption. Its head row has the title on the left and a dark "Browse collection" button (`studio.cta`) to the collection page on the right (full width under the title on phones). On phones the large first photo is always `studio.mobileFirst` (an image key from a product's `views`); its outfit is left out of the random picks. The head and items use `reveal()`. Photos are `.look__img` with `data-product-id`, so a click opens the product view
- `src/js/custom.js` — the custom clothing request section (`.custom`, last section on the homepage; copy, photo key and outfit `types` in `custom` in `products.json`). Photo on the left and form on the right on desktop, stacked on phones. The form has outfit type radios (`types`: `{ name, sizeGuide, isOther }`; "Another style" shows a required field to name it), description, name and optional date. The button is disabled until the required fields are filled and `.custom__hint` names what is missing (`custom.missing`). It reads `custom.cta` ("Add your measurements") and, once the fields are valid, opens the measurement step with `openMeasure()`; after that a "Measurements added / Change" row appears and the button becomes `custom.sendCta` ("Send request on WhatsApp"), which opens a `wa.me/<whatsapp>` link prefilled by `buildMessage()` with the measurements. Never give a form field the name `style`: it shadows `form.style` and breaks GSAP. "Open the measurement guide" opens the guide through `data-size-guide`
- Logo: `.logo` is a `currentColor` box masked by `public/img/nabl-wordmark.png` (`.logo--full` uses `nabl-logo.png`, with the tagline), both alpha masks traced from the WhatsApp JPEG the owner sent — replace with a vector original when available. The wordmark is used in the header, hero and footer; `.logo--full` is used in the preloader. On desktop the page now scrolls vertically (hero → About → New collection strip → studio → footer); the strip only turns the wheel sideways while it is fully on screen and not at the end being scrolled towards (`canScrollSideways()`), and it no longer carries `data-lenis-prevent`
- `src/js/music.js` — background music for the whole site. **Switched off at the owner's request (`music.track` is empty); set it back to `nabl-theme` to turn it on.** `initMusic()` does nothing unless `products.json` has a top-level `music: { "track": "<key>", "volume": 0.13, "rise": 14 }` (file at `public/audio/<key>.mp3` via `getAudioSrc()`; the file kept is `nabl-theme`: the first 4 minutes of the track the owner supplied, re-encoded with ffmpeg to 96 kbps with a 5s fade-out so the loop is gentle; the 39 MB original is in the git-ignored `raw-media/MP3/`. It is a commercial King Sunny Adé recording with no licence on file, the file is already on `main` and the owner chose to leave it there; confirm the rights before the site goes live). The looping `Audio` tries to start as soon as the site loads (so a reload starts the song from the beginning); where the browser blocks sound before a gesture, the same `play()` runs again on the visitor's first tap or key press. It starts at volume 0.03 and GSAP raises it to `volume` (low-medium) over `rise` seconds. It fades out and pauses when the tab is hidden or the header sound button is muted (`isSoundOn()` + the `nabl-sound` window event from `haptics.js`) and fades back in after. A missing or broken file disables it silently
- `src/js/fabricHover.js` — fabric ripple on hover for homepage photos (fine pointers only, off under reduced motion; no library). `initFabricHover()` (called last in `app.js`) delegates `pointerover/move/out` on `.collection__looks`: hovering a `.look__img` appends one shared WebGL `<canvas class="look__fabric">` (absolute, `pointer-events: none`) to that image's `.look__frame`, textured with the image itself (textures cached per `<img>`), and a fragment shader presses the picture in under the eased pointer and sends ring-shaped folds out from it with light/dark fold shading; faster pointer movement raises `uEnergy`. `strength` eases in on enter and out on leave, then the canvas is removed and the `gsap.ticker` callback stops. `pointerdown`, track scroll and resize release it at once so focus mode's FLIP never sees the canvas. Tuning lives in the `FRAGMENT` constants and `CONFIG`. This is the one place the homepage draws with WebGL; a missing or lost context just disables the effect
- `src/js/film.js` — the brand film (`film` in `products.json`: `label`, `title`, `duration`, the keys `video` (720p, mobile) and `videoLarge` (1080p, desktop) in `public/video/<key>.mp4` via `getVideoSrc()`, and `poster` in `public/img/`). The film is silent (exported without an audio track) and not interactive: no player, no play button. `createFilmLook(film)` builds the first homepage look (`.look.look--film`, no `data-collection`, so any collection filter hides it; it has no `.look__meta` — only the video shows, so code touching a look's meta must guard for `null`; in the horizontal view its frame is fixed at 9:16 so it keeps a measurable width while the video is away in the intro): a `.look__film` (`role="img"`) wrapping a muted, looping, `playsinline` `.look__video`; an IntersectionObserver plays it only while on screen, and it stays paused under reduced motion and in a hidden tab. On mobile in the vertical view the film look is a scroll-driven "runway" (`syncFilmRunway()`, rAF-throttled on scroll/resize, also called by `collection.js` on view and filter changes): `.look--film.is-runway` keeps its frame `position: sticky` under the header while an `::after` spacer of `--film-runway` (0.6 × viewport height, or more if the card is short) scrolls by, and `.look__film` is absolutely positioned with inline `left/top/width/height` interpolated (smoothstep of `scrollY / runway`) from the whole viewport — behind the white navbar — down to the frame. A `.look__scroll-hint` inside the host ("Scroll" plus a bobbing arrow over a bottom scrim; shown only in the runway) tells visitors to scroll and fades out over the first fifth of the runway (`hintFade`). So the video opens full screen and the user's own scroll shrinks it into its card; `updateActive()` leaves runway frames unscaled. There is no film intro: the preloader is text only (`loader.js`) and the film simply plays in its look
- `src/js/nav.js` — site navigation, the same on every page: Home (hamburger menu only; the logo does it on desktop), Shop (`collection.html?show=all`), Custom, Measurement guide (`data-size-guide`), About us and Contact (the footer, `id="contact"`), as `.header__nav` links on desktop (hidden in focus mode and on phones) and `.mobile-menu__item` links in the hamburger menu, with Terms of service and Shipping policy as `.mobile-menu__item--small`. Links with `data-section` scroll smoothly when that section is on the page (`scrollToElement()` in `smoothScroll.js`) and otherwise load the homepage with a hash; `getHashTarget()` makes `runLoader()` skip the preloader and land on that section. The full-screen Collection screen was removed at the owner's request
- `src/js/layers.js` — browser history for everything that opens on top of a page. `openLayer(close)` adds one history entry and `closeLayer(close)` takes it away, so the browser's or phone's Back closes the top layer (product view, cart, measurement guide, measurement step, hamburger menu) and leaves the page only when nothing is open. **Every new dialog or drawer must call both.** Entries carry `history.state = { key, depth }`; `sync()` runs once per tick and moves the history to match the stack, so closing one layer and opening another in the same click is safe. Never call `pushState`, `replaceState` or `location` directly: use `setPageUrl(url)` to change the URL in place and `leavePage(url)` to go to another page (it replaces the entry of an open layer). `scrollRestoration` is `manual`: the scroll position is saved per page `key` in `sessionStorage` on `pagehide` and restored on Back and reload (`restoreScroll()` on inner pages, `getSavedScroll()` in `loader.js`). The `.back-btn` link of inner pages goes to the previous page. **Outfit links:** an open product adds `?outfit=<product id>` to the URL (`openLayer(close, outfit)`), and `openLinkedOutfit()` in `focus/index.js` reopens it on load; the link to share is always `collection.html?outfit=<id>` (`getOutfitUrl()`), copied or shared with the panel's "Share" button. The page switches to All pieces when the outfit is not in the shown collection, and skips the preloader. Product ids are part of links customers keep, so never rename or reuse one. `collection.html` has no `og:url` on purpose: it would make apps drop the outfit from a shared link
- `src/js/mobileMenu.js` — mobile-only hamburger drawer: full-screen black menu with items in Fraunces (`--font-serif`), GSAP fade/slight-rise open and fade-out close (gated by `visibility` so the closed overlay never blocks taps), `prefersReducedMotion` snap; focuses Back on open; `aria-expanded`/`aria-hidden` sync; closes via toggle, Back, item click, or Escape. Hidden on desktop and while `body.focus-active`
- `src/js/sizeGuide.js` — the measurement guide (always called "Measurement guide" on the site; code names keep `size-guide`), a full-screen dialog built lazily from `/data/size-guide.json`. Any `[data-size-guide]` element opens it; a non-empty value picks the starting view through `shortcuts`. Left: back arrow (top left, the owner's standard position), "Where to measure" with Front / Back / Legs chips, and the drawing (`size-figure-<view>.webp`, 620×1080, labels baked in). Right: title, the "Before you measure" tip first, then one card per measurement. Choosing a card (`selectPart()`) zooms the drawing with a GSAP transform to that measurement's `box` (`[x, y, w, h]` in image pixels; the view's own `box` frames the whole body); choosing it again, "See whole body" or Escape zooms out, and a second Escape closes. The sheet is `--color-canvas`; the drawings are cut out with a transparent background so it shows around the body (keep any replacement transparent). A black help bar with the WhatsApp number is always visible at the bottom. On phones the drawing stays pinned above and only the text scrolls, so the zoom is always in view. Capture-phase `keydown` handles Escape and the Tab trap; focus returns to the trigger (or the hamburger). `body.size-guide-open` locks scroll; root is `data-lenis-prevent`
- `src/js/measure/` — the measurement step (every piece is custom made; there are no sizes, and `products.json` has no `sizes`). `openMeasure({ product, measurements, doneLabel, trigger, onDone })` opens a full-screen dialog (`--z-measure` 219, `body.measure-open`): figure on the left and fields on the right on desktop; on phones the figure is above one field at a time, and the dialog is fitted to `visualViewport` so it stays above the keyboard. `session.activeId` is the field in use (`null` = whole-body overview); the one main button runs Start / Next / Review measurements / `doneLabel`, which appears once every measurement is added or skipped; while the open field is empty it is an outlined "Skip for now", and it is disabled only while the number is out of range. The range message appears one second after typing stops; if the number fits the other unit it asks "Did you mean 34 inches?" with a button that switches the unit, so keep each `min` high enough that a normal size in inches falls below it. Skipped measurements (`session.skipped`) are left out of `values` and listed as "Not added" in the order message and counted in the cart; on this screen they are terracotta on the figure tag, the row and the section heading, and the review line offers "Add it now". On desktop and tablet the list shows one body section at a time (`session.sections`, `.measure__tab`): `openSection()` follows the open field, and the tab status replaces the count and progress bar, which only phones show; its colour comes from `data-state` (`done` green `--color-done`, `open` orange `--color-pending`, `skipped` terracotta with a hollow dot). Rows have lines between them; sections are never separated by lines (the owner's choice), and the panel should fit a 560px-high window without feeling cramped. Saved numbers are announced with a "Start fresh" button (clears `nabl-measurements`). "Get help" (a prefilled WhatsApp link) is always in the head. Copy is `form.intro` / `saved` / `review` / `skipped` / `skippedTail` in `size-guide.json`; the owner wants as little text here as possible. `figure.js` holds the vector body (half outline points in `PARTS`, traced from the orange silhouette the owner sent and mirrored, shown on the site's light background because the owner asked for its black background to be removed; the owner wants only measurement lines on it: no guide lines, joints or corner frame; leader lines are grey) and reshapes it to the entered numbers: `getShape(values)` turns each measurement into a width factor against `REFERENCE` (outseam changes leg length; parts not entered yet follow the average build; neighbouring parts are blended so odd combinations stay smooth), and `drawFigure()` redraws the paths and returns the label anchors and zoom boxes, which move with the body. The head, wrist and hands barely change, and shorts/inseam do not affect the shape. It is a front-view guide, not to scale. `stage.js` animates a camera object with GSAP and redraws the SVG `viewBox`, HTML labels and leader lines each frame, so zooming stays sharp. `measures.js` has unit conversion, range checks and `localStorage` (`nabl-measurements`, reused for the next outfit). Values are always kept in cm; `unit` (`cm` / `in`) only affects display. Which measurements an outfit needs comes from `garments` in `size-guide.json`, keyed by the product's `sizeGuide` (`kaftan`, `kaftan-short`, `agbada` wide sleeves, `agbada-inner` with an inner top, `other` = everything), plus `head` when the product has `"cap": true`; `groups` sets the order and headings of the list and `fromBack` marks measurements taken from behind. These choices were read from the photos, not supplied by the brand. In the order message, outfits are merged into one measurement list only when every measurement they both need matches, skipped ones included; `min` / `max` per measurement are in cm and were chosen by us, not the brand
- `src/js/cart.js` — the cart: `items` (`{ id, color, qty, measurements: { unit, values } }`, one line per product + colour + measurements; saved items without measurements are dropped) persisted in `localStorage` under `nabl-cart`; prices, names and images are always resolved from `products.json` at render time (items whose product no longer exists are pruned on open). `initCart()` loads the items, sets the header count (total quantity) and opens the drawer from any `[data-cart]` element (the header Cart button); `addToCart(id, color, measurements)` adds or bumps a line (max 10 per line); `openCart(trigger)` / `closeCart()`. The `.cart` drawer is built lazily on first open and is a white sheet right-aligned inside `--focus-pad` over the frosted backdrop on desktop (`--cart-width` 420px), full-screen on mobile, `--z-cart` 218, `body.cart-open` scroll lock, `data-lenis-prevent`, capture-phase Escape (focus mode stays open underneath) and Tab trap, focus returns to the trigger. The title is "Your cart", with no eyebrow. Lines show thumbnail, name, colour (a square swatch and its name, or "Colour: …" without a swatch for a typed colour; no collection name), a "Your measurements" button that reopens the measurement step to edit that line, a −/+ quantity stepper, Remove and the line price; only the list scrolls, the footer stays pinned. Footer: subtotal (unpriced pieces are left out and shown as "From ₦n +"; a note says these are starting prices; the whole subtotal row is hidden when nothing is priced) and the checkout link "Place my order on WhatsApp" — a `wa.me/<whatsapp>` deep link (number from `products.json` `whatsapp`) prefilled by `buildOrderMessage()` with each outfit (name, colour, quantity), subtotal, the measurements (listed once when all lines share them) and a closing request for the invoice. Empty state has a "Continue browsing" button
- `src/js/addedFlight.js` — the "added to cart" animation. `playAdded({ src, colour, target, onLand })` (called by `addToCart()`; the item is saved before it starts) shows the outfit photo as a card, a needle stitches round its edge, then it arcs into the header Cart button, which bounces while small fabric squares in the chosen colour fall (terracotta for a typed colour). `onLand` is `showAdded()`, so the header text changes when the card lands. About 1.1s to landing (the owner asked for it to be fast); never blocks taps; adding again finishes the running one at once. Reduced motion skips it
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
- Each product has an `id` (e.g., `"nabl-001"`) and an `imageKey` (e.g., `"image 3"`); `colors` (swatches), `note` (designer's note), `inStock` (sold-out CTA), and `sizeGuide` (garment id that picks the measurements in `size-guide.json`), `cap` (adds the head measurement) are all consumed by the panel
- Optional `views`: array of image keys (same format as `imageKey`, files in `public/img/`) shown after the grid hero in the product view, e.g. `"views": ["agbada-seated", "agbada-detail"]`
- Homepage looks are rendered from `products.json` in array order (first product = first look and the loader's landing image); `.look__img` carries `data-product-id`
- Prices are starting prices supplied by the brand (WhatsApp, 30 December 2026, with the 10k they asked to add already included), stored as plain naira numbers. `formatPrice()` writes them as "From ₦n" everywhere, the cart subtotal and order message included
- `price: null` shows no price at all (`formatPrice()` returns an empty string): the collection page, Lookbook and product panel have no price line, cart lines have no price and the cart's subtotal row is hidden until something is priced
- `getProductById(data, id)` looks up products by ID — no more filename regex parsing
- Orders are placed over WhatsApp: "Add your measurements" opens the measurement step, whose last button adds the outfit, colour and measurements to the cart without opening the drawer: the button reads "Added to cart" on a terracotta background for 5 s (`ADDED_HOLD`) with a `success` haptic; the header Cart button also reads "Added to cart" (`.is-added`, terracotta, set by `addToCart()` via `showAdded()` in `cart.js`) for the same 5 s, then returns to "Cart (n)" with the new count. The drawer opens from the header Cart button; its checkout link is a `wa.me` deep link prefilled with the order (see `cart.js`). There is no payment or backend — availability, delivery and payment are confirmed in the chat. The top-level `whatsapp` in `products.json` and `size-guide.json` (digits only) receives every WhatsApp message and `phone` is for calls; the owner wants one number, +234 806 436 1140, for everything, so keep them the same (a different WhatsApp number was tried and dropped); the footer keeps a `tel:` link
- `public/data/size-guide.json` — size guide content: `tips`, `help`, `phone`/`phoneLabel`, `whatsapp`/`whatsappLabel`, `shortcuts` (product size-guide id → view id) and `views` (each `id`, `label`, `image`, `alt`, `box`, and `measure`: the measurement names on that drawing with a zoom `box` and a short how-to written by us, not supplied by the brand; the order step shows the same how-to)
- Footer contacts (`.footer__contact`) are an icon plus the handle or number: Instagram `houseofnabl_` and WhatsApp `+234 806 436 1140` (opens `wa.me/2348064361140`). The brand has no email address: do not add one
- Share preview: `public/img/share.jpg` (1200×630 JPEG, three hero photos side by side) is the `og:image` / `twitter:image` in `index.html`, referenced by absolute `https://houseofnabl.com` URL (link previews need one); rebuild it when the hero photos change

## Product Photography Pipeline

- Web video is exported with ffmpeg from the raw edit, without audio (`-an`): 1080×1920 (`nabl-film-hd`) and 720×1280 (`nabl-film`), H.264 CRF 26, `-movflags +faststart`; poster is a 720×1280 WebP frame. Raw footage and photo originals must not be committed or left in `public/` for a build (everything in `public/` ships); they live in the git-ignored `raw-media/` folder at the project root
- The homepage shows full photographs with their backdrops (vertical and horizontal views). The catalogue is 13 looks: seven in "New collection" (`nabl-021`–`027`, exported at 1080px wide from `raw-media/studio-photos/`, shown by default) and six older looks with no `collection` field (the owner removed the "Native 2026" name; they appear only under All pieces and in the studio section, with no collection label); the old transparent cut-out placeholders (`image N.webp`, Fall/Summer 2025 products) have been removed. Image keys are `<look>-NN` (`ivory-agbada-01` … ): `-01` is the standing full-length hero, the rest are `views`. The source photos are WhatsApp-compressed (854×1280) and some carry the photographer's signature; replace them with originals when available. Names and descriptions were written from the photos
- The New collection covers (`imageKey` of `nabl-021`–`027`, except the charcoal `nabl-023`) were chosen by the owner and are not the `-01` files; do not swap them back. For other products the hero image (`imageKey`) should be a standing, full-length shot; seated, close-up and detail shots go in `views`
- Colour-correct each shoot by hand (warm backdrops tint cream fabric)
- If transparent cut-outs are used again: `scripts/normalise_figures.py <in> <out>` (Python 3 + Pillow): trims each transparent PNG/WebP to the figure, scales it to the same height (`--figure-height`, default 0.86 of the canvas), centres it on a shared floor line (`--floor` 0.95), adds the same soft ground shadow (`--no-shadow` to skip) and writes 600×800 WebP (`--width`/`--height`). Width-limited figures (very wide poses) are reported. Files without transparency are skipped

## Code Style Guidelines

### Imports
- Default imports for libraries: `import gsap from 'gsap'`, `import Lenis from 'lenis'`
- Named imports for subpath/local: `import { reveal } from './reveal.js'`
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
- PascalCase: third-party constructors (`Lenis`)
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
- Mobile (sideways carousel): the gallery is `overflow: hidden` with `touch-action: pan-y`, not a native scroller, so a vertical swipe that starts on the photo always scrolls the sheet (it did not on the owner's phone when the gallery scrolled natively); `initSwipe()` moves `scrollLeft` with the finger and `slideTo()` settles on a slide with GSAP; no scaling; the active index is `scrollLeft / clientWidth`
- Updates indicator's active thumbnail and counter

### Scroll Indicator
- Desktop: absolute left, bottom-aligned, frosted glass pill (blur 12px, 70% white)
- Mobile: a white 40px bar in the scroll sheet's flow, directly under the gallery and above the panel title (thumbnails pushed right); `scrollGalleryTo()` scrolls sideways there; it fades out on close
- Shows "Scroll" label ("Swipe" on phones), counter (01/04), and 4 image thumbnails
- Only rendered when a product gallery has 2+ slides (`viewCount > 1`); single-image products show no indicator/counter
- Thumbnails are real `<button type="button">` elements; the active one carries `aria-current="true"`
- Active thumbnail has thin black outline; inactive ones at 30% opacity
- Clicking a thumbnail scrolls the gallery to that image (via shared `scrollGalleryTo()`)
- Has `pointer-events: auto` (parent content wrapper is `pointer-events: none`)

### Panel
- 332px wide, right-aligned, bottom-aligned on desktop
- Contains: collection name (uppercase, 11px, stone-600; the owner asked for it this small), product name (30px Fraunces), starting price (18px, directly under the name because the owner missed it on the button; the CTA carries no price; semi-bold 600, bold felt too heavy to the owner), description (cut to two lines with a "more" / "less" button, `initDescription()`), color swatches (dynamic from `product.colors`), "How to order" and "Delivery" as fold-out rows (`createRow()` / `initRows()`, closed by default, one open at a time, chevron icon), a one-line summary, CTA button ("Add your measurements")
- Panel slides up from below (translateY drawer animation)
- On mobile: details are a vertically scrollable sheet — full-width `object-fit: cover` image filling the gallery box (no background shows around it), `--focus-peek` (184px) of the sheet shows below it, so the thumbnails, name and price are on screen as soon as it opens (the owner found a taller photo hid the details; sized with `svh` so browser bars never cover them), and the CTA sits at the card's end, reached by scrolling. Only desktop fits all information in the viewport
- Out-of-stock products (`inStock: false`) render a disabled "Sold out" CTA (`.is-sold-out`, `aria-disabled`)
- There is no size selection: the CTA reads "Add your measurements" and opens the measurement step
- Colour choice: every outfit offers at most five swatches (`MAX_COLOURS` in `panel.js`; the owner asked for 3–5): its own colour first (`product.colors`, selected by default), then the shared five-colour `palette` in `products.json`; plus "Another colour", which opens a text field and, clicked again, closes it and returns to the last swatch (40 characters; the CTA is disabled while it is empty). Typed colours are free text, so pass them through `escapeHtml()` (`utils/dom.js`) before `innerHTML`; the order message marks them "(custom colour)". Swatches are `<button type="button">` with `aria-pressed`, `.selected` and `aria-label` = colour name; the label names the choice and says which colour the photos show when it differs. The palette was chosen from the photographed outfits, not supplied by the brand
- Desktop `.hero__focus-panel-wrapper` is capped between the header and `--focus-pad`; only the text (`.hero__focus-panel`) scrolls when the screen is short, so the CTA keeps its full 48px and is always visible. Labels are stone-900, their content stone-600
- Between 769px and 1175px the photo is centred in the space left of the panel instead of the window, and the indicator shows only its thumbnails, centred on the photo. `sideBreak`, `galleryWidth`, `panelWidth` and `panelGap` in `focus/index.js` mirror the CSS values; `getShownRect()` gives the clone the size the photo is really shown at
- Mobile scroll sheet: `.hero__focus-content` becomes the scroller (`overflow-y: auto`, `pointer-events: auto`, `padding-top: var(--header-height)`, `data-lenis-prevent`); `.hero__focus-gallery--mobile` is `calc(100svh - var(--header-height) - var(--focus-peek))` tall (min 260px) with `object-fit: cover` images held near the top (`object-position: 50% 15%`, so heads are not cut); the FLIP clone lands on the gallery box (`computeMobileTarget()`) by animating `x`/`y`/`width`/`height` (not scale, so its `cover` crop morphs without stretching), and `flipOut()` takes the starting size back as its fourth argument

### Header During Focus Mode
- Header becomes `position: fixed; z-index: 200` with transparent background
- Shows the back arrow (replaces logo), sound button, Cart counter
- The back arrow is a `<button type="button">` element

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
- Every dismiss control is the same left-facing back arrow at the top left (`.back-btn` with `BACK_ICON` from `utils/dom.js`, inline SVG in the HTML menus, `aria-label="Back"`), never "Back" text or "Close"
- The header is solid on inner pages, over the phone product view, and on the homepage once About has scrolled past (`.header.is-solid`, set in `about.js`), so its text never sits on photos

## CSS Conventions
- Plain CSS (no preprocessor)
- CSS custom properties in `:root` for all design tokens (color, font, spacing, typography scale)
- Stone palette: 900 (darkest) through 50 (lightest)
- Z-index scale: `--z-overlay` (100) through `--z-header-focus` (200)
- Focus mode tokens: `--focus-pad`, `--focus-gallery-width`, `--focus-panel-width`
- `@font-face` for Freestyle Script and Motterdam (self-hosted in `/public/font/`)
- Google Fonts loaded via `<link>` in `index.html` head (Fraunces + Roboto)
- Reset via `* { box-sizing: border-box; margin: 0; padding: 0; }`
- `prefers-reduced-motion` media query at bottom of stylesheet
- `body.focus-active` class controls scroll lock + header positioning
- Homepage classes: `.loader*`, `.collection[data-view]`, `.collection__looks`, `.look` (`.is-active`), `.look__frame`, `.look__img`, `.look__meta` (`__collection`, `__name`, `__price`); tokens `--look-height`, `--look-strip-height`. Active-frame emphasis is a transform (`scale`) on `.look__frame`; nothing in the column animates layout
- Footer uses `::after` pseudo-element on `> span:not(:last-child)` for `/` separators
- Backgrounds are plain `--color-canvas`: the owner had the old grid and dot pattern removed, do not bring it back

## Design System Tokens

### Color — brand + Stone palette (code is source of truth)
- `--color-primary`: `#A4674C` (terracotta — links, focus rings, high-impact accents; never for long-form text)
- `--color-canvas`: `#F5EFE6` (warm off-white with a hint of brown, the owner's choice: page, dialogs, preloader, header, photo placeholders; the frosted overlays use the same colour at 70%)
- `--color-done`: `#2F6B3C`, `--color-pending`: `#C2410C` (section status in the measurement step only)
- `--stone-900`: `#1C1917` (primary text, high-contrast surfaces)
- `--stone-800`: `#292524` (secondary text, dark elements, CTA background)
- `--stone-700`: `#44403C` (muted text, labels)
- `--stone-600`: `#57534E` (captions, secondary controls, running paragraph text)
- `--stone-500`: `#78716C` (placeholders, low-emphasis UI)
- `--stone-400`: `#A8A29E` (standard borders, dividers, micro-labels)
- `--stone-300`: `#D6D3D1` (light dividers, disabled surfaces)
- `--stone-200`: `#E7E5E4` (hover states, subtle component backgrounds)
- `--stone-100`: `#F5F5F4` (light dividers; the footer is `#000` with white text)
- `--stone-50`: `#FAFAF9` (light text on dark surfaces)

### Typography
- Fraunces: every heading (weight 300 for the big section titles, 400 for smaller ones; only 300–400 is loaded)
- Roboto: body, buttons, inputs, microcopy, navigation, links, collection labels (14px uppercase)
- Motterdam: designer's note only
- Size tokens: `--font-size-body` 1rem, `--font-size-small` 0.9375rem, `--font-size-caption` 0.875rem. Many visitors are older: no text below 14px (except the drawing labels on phones, 12px, and the collection name in the product panel, 11px) and small text is stone-600 or darker
- `--font-size-title` is the shared section title size (New collection, studio, custom): `clamp(44px, 5vw, 84px)`, on phones `clamp(32px, 9.6vw, 56px)`. Phone sizes live together at the end of the `max-width: 768px` block: headings scale with `vw`. Add new phone sizes there
- Heads-up: the legacy design-system doc specified a 21px base type scale; the code uses 16px (1rem). The code is authoritative.

### Spacing scale (px)
- `--space-sm` 0.5rem (8px), `--space-md` 1rem (16px), `--space-lg` 2rem (32px), `--space-xl` 3rem (48px)

### Z-index scale
- `--z-header` 50 (sticky header), `--z-overlay` 100 (overlay), `--z-content` 101 (content wrapper + gallery), `--z-panel` 102, `--z-note` 102, `--z-indicator` 103, `--z-header-focus` 200 (fixed header in focus mode), `--z-added` 205 (added-to-cart animation), `--z-menu` 210 (mobile menu), `--z-cart` 218 (cart drawer), `--z-size-guide` 220 (size guide, above focus mode and the menu), `--z-loader` 300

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
