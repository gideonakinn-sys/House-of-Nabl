import Lenis from 'lenis';
import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';

const CONFIG = {
  lerp: 0.09,
  jumpDuration: 1.4,
};

let lenis = null;

export function initSmoothScroll() {
  if (lenis) lenis.destroy();

  lenis = new Lenis({
    lerp: CONFIG.lerp,
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: !prefersReducedMotion(),
    wheelMultiplier: 1,
    touchMultiplier: 1.5,
  });

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });

  gsap.ticker.lagSmoothing(0);
}

export function scrollToElement(el) {
  if (lenis && !prefersReducedMotion()) {
    lenis.resize();
    lenis.scrollTo(el, { force: true, duration: CONFIG.jumpDuration, easing: gsap.parseEase('power2.inOut') });
    return;
  }
  jumpTo(el.getBoundingClientRect().top + window.scrollY);
}

export function jumpTo(y) {
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(y, { immediate: true, force: true });
    return;
  }
  window.scrollTo(0, y);
}
