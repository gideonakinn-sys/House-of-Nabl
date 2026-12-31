import { initSmoothScroll } from './smoothScroll.js';
import { initLayers, restoreScroll } from './layers.js';
import { initMobileMenu } from './mobileMenu.js';
import { initSizeGuide } from './sizeGuide.js';
import { initCart } from './cart.js';
import { initMeasure } from './measure/index.js';
import { initFocus, openLinkedOutfit } from './focus/index.js';
import { initNav } from './nav.js';
import { initFabricHover } from './fabricHover.js';
import { initHaptics } from './utils/haptics.js';
import { initMusic } from './music.js';
import { initPieces } from './pieces.js';
import { reveal, startReveal } from './reveal.js';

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
  reveal(document.querySelectorAll('.info > :not(.back-btn)'));
  startReveal();
  await initPieces();
  restoreScroll();
  initFabricHover();
  await openLinkedOutfit();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
