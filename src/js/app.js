import { initSmoothScroll } from './smoothScroll.js';
import { initLayers } from './layers.js';
import { initMobileMenu } from './mobileMenu.js';
import { initSizeGuide } from './sizeGuide.js';
import { initCart } from './cart.js';
import { initMeasure } from './measure/index.js';
import { initFocus, openLinkedOutfit } from './focus/index.js';
import { initCollection } from './collection.js';
import { initNav } from './nav.js';
import { runLoader } from './loader.js';
import { initFabricHover } from './fabricHover.js';
import { initHaptics } from './utils/haptics.js';
import { initMusic } from './music.js';
import { syncPlayback } from './film.js';
import { startReveal } from './reveal.js';
import { initHero, revealHero } from './hero.js';
import { initAbout } from './about.js';
import { initStudio } from './studio.js';
import { initCustom } from './custom.js';

async function init() {
  initSmoothScroll();
  initLayers();
  initHaptics();
  initMusic();
  initMobileMenu();
  initSizeGuide();
  initCart();
  initMeasure();
  initFocus();
  initNav();
  const sources = await initCollection();
  const heroSources = await initHero();
  initAbout();
  await initStudio();
  await initCustom();
  await runLoader(heroSources.concat(sources));
  syncPlayback();
  revealHero();
  startReveal();
  initFabricHover();
  await openLinkedOutfit();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
