import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';
import { jumpTo } from './smoothScroll.js';

const CONFIG = {
  minDuration: 2.4,
  maxWait: 6000,
  fontWait: 1500,
  preloadCount: 4,
  durationIn: 1.1,
  durationOut: 0.8,
  font: '64px Motterdam',
};

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function preload(sources) {
  return Promise.all(sources.map((src) => new Promise((resolve) => {
    const img = new Image();
    img.onload = resolve;
    img.onerror = resolve;
    img.src = src;
  })));
}

function waitForFont() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.race([document.fonts.load(CONFIG.font).catch(() => {}), wait(CONFIG.fontWait)]);
}

function fadeIntoPage(loader, duration) {
  return new Promise((resolve) => {
    document.body.classList.remove('is-loading');
    jumpTo(0);
    gsap.to(loader, {
      opacity: 0,
      duration,
      ease: 'power2.inOut',
      onComplete: () => {
        loader.remove();
        resolve();
      },
    });
  });
}

export async function runLoader(sources) {
  const loader = document.querySelector('.loader');
  if (!loader) return;

  const brand = loader.querySelector('.loader__brand');
  const images = Promise.race([preload(sources.slice(0, CONFIG.preloadCount)), wait(CONFIG.maxWait)]);

  await waitForFont();

  if (prefersReducedMotion()) {
    gsap.set(brand, { opacity: 1 });
    await images;
    await fadeIntoPage(loader, 0.3);
    return;
  }

  gsap.fromTo(brand, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: CONFIG.durationIn, ease: 'power3.out' });
  await Promise.all([images, wait(CONFIG.minDuration * 1000)]);
  await fadeIntoPage(loader, CONFIG.durationOut);
}
