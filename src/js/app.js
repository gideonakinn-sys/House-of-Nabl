import { initSmoothScroll } from './smoothScroll.js';
import { initMobileMenu } from './mobileMenu.js';
import { initSizeGuide } from './sizeGuide.js';
import { initCart } from './cart.js';
import { initFocus } from './focus/index.js';
import { initCollection, initReveal } from './collection.js';
import { initCollectionMenu } from './collectionMenu.js';
import { runLoader } from './loader.js';
import { initFabricHover } from './fabricHover.js';
import { initHaptics } from './utils/haptics.js';
import { initMusic } from './music.js';
import { initHero, revealHero } from './hero.js';
import { initAbout } from './about.js';

async function init() {
  initSmoothScroll();
  initHaptics();
  initMusic();
  initMobileMenu();
  initSizeGuide();
  initCart();
  initFocus();
  initCollectionMenu();
  const sources = await initCollection();
  await initHero();
  initAbout();
  await runLoader(sources);
  revealHero();
  initReveal();
  initFabricHover();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
