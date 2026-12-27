import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';
import { jumpTo } from './smoothScroll.js';
import { getHashTarget } from './nav.js';

const CONFIG = {
  minDuration: 3.6,
  maxWait: 6000,
  fontWait: 1500,
  preloadCount: 4,
  writeSpeed: 0.19,
  writePause: 0.14,
  writeDelay: 0.25,
  durationOut: 0.8,
  durationSkip: 0.4,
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

function writeWords(words) {
  const timeline = gsap.timeline({ delay: CONFIG.writeDelay });
  words.forEach((word) => {
    timeline.to(word, {
      '--written': '100%',
      duration: word.textContent.length * CONFIG.writeSpeed,
      ease: 'sine.inOut',
    }, '>' + CONFIG.writePause);
  });
}

function fadeIntoPage(loader, duration) {
  return new Promise((resolve) => {
    document.body.classList.remove('is-loading');
    const target = getHashTarget();
    jumpTo(target ? target.getBoundingClientRect().top + window.scrollY : 0);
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
  if (getHashTarget()) {
    await fadeIntoPage(loader, CONFIG.durationSkip);
    return;
  }

  const brand = loader.querySelector('.loader__brand');
  const images = Promise.race([preload(sources.slice(0, CONFIG.preloadCount)), wait(CONFIG.maxWait)]);

  await waitForFont();

  const words = brand.querySelectorAll('.loader__word');

  if (prefersReducedMotion()) {
    gsap.set(words, { '--written': '100%' });
    gsap.set(brand, { opacity: 1 });
    await images;
    await fadeIntoPage(loader, 0.3);
    return;
  }

  gsap.set(brand, { opacity: 1 });
  writeWords(words);
  await Promise.all([images, wait(CONFIG.minDuration * 1000)]);
  await fadeIntoPage(loader, CONFIG.durationOut);
}
