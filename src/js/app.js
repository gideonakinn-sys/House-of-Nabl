import { initSmoothScroll } from './smoothScroll.js';
import { initMobileMenu } from './mobileMenu.js';
import { initSizeGuide } from './sizeGuide.js';
import { initCart } from './cart.js';
import { runFilmIntro } from './film.js';
import { initFocus } from './focus/index.js';
import { initCollection, initReveal } from './collection.js';
import { initCollectionMenu } from './collectionMenu.js';
import { runLoader } from './loader.js';
import { initFabricHover } from './fabricHover.js';
import { initHaptics } from './utils/haptics.js';

async function init() {
  initSmoothScroll();
  initHaptics();
  initMobileMenu();
  initSizeGuide();
  initCart();
  initFocus();
  initCollectionMenu();
  const sources = await initCollection();
  const played = await runFilmIntro();
  if (!played) await runLoader(sources);
  initReveal();
  initFabricHover();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
