import { initSmoothScroll } from './smoothScroll.js';
import { initReveal } from './animations/reveal.js';
import { initHover } from './animations/hover.js';
import { initTilt } from './animations/tilt.js';
import { initMobileMenu } from './mobileMenu.js';
import { initFocus } from './focus/index.js';

function init() {
  initSmoothScroll();
  initReveal();
  initHover();
  initTilt();
  initMobileMenu();
  initFocus();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
