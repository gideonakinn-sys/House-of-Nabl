import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';
import { fetchProducts, getCollectionUrl, getImageSrc } from './utils/data.js';

const CONFIG = {
  durationIn: 1.6,
  ease: 'power3.out',
  introScale: 1.08,
};

let root = null;
let data = null;
let isBuilt = false;
let isRevealed = false;

function createMedia(image) {
  return '<img class="hero-split__media" src="' + getImageSrc(image.image) + '" alt="' + image.alt + '" decoding="sync" fetchpriority="high" />';
}

function build() {
  const hero = data.hero;
  const url = getCollectionUrl(data, data.featured);
  isBuilt = true;

  root.innerHTML = [
    '<div class="hero-split__panel">' + createMedia(hero.left) + '</div>',
    '<a href="' + url + '" class="hero-split__panel hero-split__panel--look" aria-label="' + hero.cta + '">',
      createMedia(hero.right),
    '</a>',
    '<div class="hero-split__brand">',
      '<span class="logo hero-split__logo" role="img" aria-label="Nabl"></span>',
      '<a href="' + url + '" class="hero-split__cta">' + hero.cta + '</a>',
    '</div>',
  ].join('');


  if (isRevealed || prefersReducedMotion()) return;
  gsap.set(root.querySelectorAll('.hero-split__media'), { scale: CONFIG.introScale });
  gsap.set(root.querySelector('.hero-split__brand'), { opacity: 0 });
}

function sync() {
  if (!isBuilt && !isMobile()) build();
}

export function revealHero() {
  isRevealed = true;
  if (!isBuilt || prefersReducedMotion()) return;
  gsap.to(root.querySelectorAll('.hero-split__media'), {
    scale: 1,
    duration: CONFIG.durationIn,
    ease: CONFIG.ease,
    overwrite: 'auto',
  });
  gsap.to(root.querySelector('.hero-split__brand'), {
    opacity: 1,
    duration: CONFIG.durationIn,
    ease: CONFIG.ease,
    overwrite: 'auto',
  });
}

export async function initHero() {
  root = document.querySelector('.hero-split');
  if (!root) return [];

  const loaded = await fetchProducts();
  if (!loaded || !loaded.hero) return [];
  data = loaded;

  sync();
  window.addEventListener('resize', sync);
  return isBuilt ? [getImageSrc(data.hero.left.image), getImageSrc(data.hero.right.image)] : [];
}
