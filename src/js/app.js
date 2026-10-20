import { initSmoothScroll } from './smoothScroll.js';
import { initMobileMenu } from './mobileMenu.js';
import { initSizeGuide } from './sizeGuide.js';
import { initFocus } from './focus/index.js';
import { initCollection, initReveal } from './collection.js';
import { initCollectionMenu } from './collectionMenu.js';
import { runLoader } from './loader.js';

async function init() {
  initSmoothScroll();
  initMobileMenu();
  initSizeGuide();
  initFocus();
  initCollectionMenu();
  const sources = await initCollection();
  await runLoader(sources);
  initReveal();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
