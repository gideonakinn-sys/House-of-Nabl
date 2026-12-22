import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';
import { fetchProducts, getImageSrc, getVideoSrc } from './utils/data.js';
import { scrollToY } from './smoothScroll.js';

const CONFIG = {
  durationIn: 1.1,
  stagger: 0.14,
  rise: 56,
  ease: 'power3.out',
  hoverScale: 1.04,
  hoverDuration: 0.9,
  visibleShare: 0.2,
};

let root = null;
let video = null;
let data = null;
let isOnScreen = false;

function syncPlayback() {
  if (!video) return;
  if (isOnScreen && !isMobile() && !prefersReducedMotion() && !document.hidden) {
    const attempt = video.play();
    if (attempt) attempt.catch(() => {});
    return;
  }
  video.pause();
}

function goToCollection() {
  const section = document.querySelector('.collection');
  const header = document.querySelector('.header');
  if (!section) return;
  scrollToY(section.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0));
}

function build() {
  const film = data.film;
  const hero = data.hero;

  root.innerHTML = [
    '<div class="hero-split__panel hero-split__panel--film" role="img" aria-label="House of Nabl film: ' + film.title + '">',
      '<video class="hero-split__media" src="' + getVideoSrc(film.videoLarge || film.video) + '" poster="' + getImageSrc(film.poster) + '" muted loop playsinline preload="auto" tabindex="-1" aria-hidden="true"></video>',
      '<div class="hero-split__caption" aria-hidden="true">',
        '<p class="hero-split__label">' + film.label + ' \u00B7 ' + film.duration + '</p>',
      '</div>',
    '</div>',
    '<button type="button" class="hero-split__panel hero-split__panel--look">',
      '<img class="hero-split__media" src="' + getImageSrc(hero.image) + '" alt="' + hero.alt + '" decoding="async" />',
      '<span class="hero-split__caption">',
        '<span class="hero-split__label">' + hero.label + '</span>',
        '<span class="hero-split__title">' + hero.title + '</span>',
        '<span class="hero-split__cta">' + hero.cta + '</span>',
      '</span>',
    '</button>',
    '<div class="hero-split__brand"><span class="logo logo--full" role="img" aria-label="Nabl, heritage in every thread"></span></div>',
  ].join('');

  video = root.querySelector('video');
  video.muted = true;

  const lookPanel = root.querySelector('.hero-split__panel--look');
  const lookImg = lookPanel.querySelector('img');
  lookPanel.addEventListener('click', goToCollection);
  lookPanel.addEventListener('pointerenter', () => {
    if (prefersReducedMotion()) return;
    gsap.to(lookImg, { scale: CONFIG.hoverScale, duration: CONFIG.hoverDuration, ease: CONFIG.ease, overwrite: 'auto' });
  });
  lookPanel.addEventListener('pointerleave', () => {
    gsap.to(lookImg, { scale: 1, duration: CONFIG.hoverDuration, ease: CONFIG.ease, overwrite: 'auto' });
  });

  const observer = new IntersectionObserver((entries) => {
    isOnScreen = entries[0].isIntersecting;
    syncPlayback();
  }, { threshold: CONFIG.visibleShare });
  observer.observe(root);
}

function sync() {
  if (!root || !data) return;
  if (!video && !isMobile()) build();
  syncPlayback();
}

export function revealHero() {
  if (!root || !video || prefersReducedMotion()) return;
  gsap.fromTo(root.querySelectorAll('.hero-split__panel'), { opacity: 0, y: CONFIG.rise }, {
    opacity: 1,
    y: 0,
    duration: CONFIG.durationIn,
    ease: CONFIG.ease,
    stagger: CONFIG.stagger,
    overwrite: 'auto',
  });
  gsap.fromTo(root.querySelector('.hero-split__brand'), { opacity: 0 }, {
    opacity: 1,
    duration: CONFIG.durationIn,
    delay: CONFIG.stagger * 3,
    ease: CONFIG.ease,
    overwrite: 'auto',
  });
}

export async function initHero() {
  root = document.querySelector('.hero-split');
  if (!root) return;

  const loaded = await fetchProducts();
  if (!loaded || !loaded.hero || !loaded.film) return;
  data = loaded;

  sync();
  window.addEventListener('resize', sync);
  document.addEventListener('visibilitychange', syncPlayback);
}
