import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { formatPrice, isMobile, prefersReducedMotion } from './utils/dom.js';
import { fetchProducts, getImageSrc } from './utils/data.js';
import { jumpTo } from './smoothScroll.js';
import { createFilmLook, syncFilmRunway } from './film.js';
import { haptic } from './utils/haptics.js';

gsap.registerPlugin(ScrollTrigger);

const CONFIG = {
  durationIn: 0.7,
  stagger: { amount: 0.3 },
  ease: 'power3.out',
  metaDuration: 0.35,
  revealY: 48,
  inactiveScale: 0.8,
  mobileInactiveScale: 0.86,
  activeReach: 0.9,
};

let section = null;
let track = null;
let revealTweens = [];
let activeTicking = false;
let activeCollection = null;

function createLook(product, index) {
  const el = document.createElement('article');
  el.className = 'look';
  el.dataset.collection = product.collection;
  el.innerHTML = [
    '<div class="look__frame">',
      '<img class="look__img" src="' + getImageSrc(product.imageKey) + '" alt="' + product.name + '" data-product-id="' + product.id + '"' + (index > 2 ? ' loading="lazy"' : '') + ' decoding="async" />',
    '</div>',
    '<div class="look__meta">',
      '<p class="look__collection">' + product.collection + '</p>',
      '<h2 class="look__name">' + product.name + '</h2>',
      product.price ? '<p class="look__price">' + formatPrice(product.price) + '</p>' : '',
    '</div>',
  ].join('');
  return el;
}

function getLooks() {
  return Array.from(track.querySelectorAll('.look:not([hidden])'));
}

function hasHover() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function getView() {
  return section.dataset.view;
}

function setMetaVisible(look, visible) {
  const meta = look.querySelector('.look__meta');
  if (!meta) return;
  gsap.to(meta, {
    opacity: visible ? 1 : 0,
    y: visible ? 0 : 6,
    duration: CONFIG.metaDuration,
    ease: CONFIG.ease,
    overwrite: 'auto',
  });
}

function resetMeta() {
  const metas = track.querySelectorAll('.look__meta');
  gsap.killTweensOf(metas);
  if (getView() === 'horizontal' && hasHover()) {
    gsap.set(metas, { opacity: 0, y: 6 });
  } else {
    gsap.set(metas, { clearProps: 'opacity,transform' });
  }
}

function initMetaHover() {
  track.addEventListener('pointerover', (e) => {
    if (getView() !== 'horizontal' || !hasHover()) return;
    const look = e.target.closest('.look');
    if (look) setMetaVisible(look, true);
  });

  track.addEventListener('pointerout', (e) => {
    if (getView() !== 'horizontal' || !hasHover()) return;
    const look = e.target.closest('.look');
    if (!look || look.contains(e.relatedTarget)) return;
    setMetaVisible(look, false);
  });

  track.addEventListener('focusin', (e) => {
    if (getView() !== 'horizontal' || !hasHover()) return;
    const look = e.target.closest('.look');
    if (look) setMetaVisible(look, true);
  });

  track.addEventListener('focusout', (e) => {
    if (getView() !== 'horizontal' || !hasHover()) return;
    const look = e.target.closest('.look');
    if (look) setMetaVisible(look, false);
  });
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function updateActive() {
  activeTicking = false;
  if (!track || getView() !== 'vertical') return;

  const looks = getLooks();
  const mid = window.innerHeight / 2;
  const mobile = isMobile();
  const minScale = mobile ? CONFIG.mobileInactiveScale : CONFIG.inactiveScale;

  const states = looks.map((look) => {
    const frame = look.querySelector('.look__frame');
    const r = frame.getBoundingClientRect();
    const h = frame.offsetHeight;
    const t = smoothstep(1 - Math.min(Math.abs(r.top + r.height / 2 - mid) / (h * CONFIG.activeReach), 1));
    return { look, frame, t, scale: minScale + (1 - minScale) * t, w: frame.offsetWidth, h };
  });

  states.forEach((s) => {
    if (s.look.classList.contains('is-runway')) {
      s.frame.style.transform = '';
      return;
    }
    s.frame.style.transform = 'scale(' + s.scale + ')';
    s.look.classList.toggle('is-active', s.t > 0.5);
    const meta = s.look.querySelector('.look__meta');
    if (!meta) return;
    meta.style.opacity = mobile ? '' : String(s.t);
    meta.style.transform = mobile ? 'translate(' + (s.w * (1 - s.scale) / 2) + 'px, ' + (-s.h * (1 - s.scale) / 2) + 'px)' : '';
    meta.style.width = mobile ? (s.w * s.scale) + 'px' : '';
  });
}

function requestActive() {
  if (activeTicking) return;
  activeTicking = true;
  requestAnimationFrame(updateActive);
}

function clearActive() {
  track.querySelectorAll('.look').forEach((look) => {
    look.classList.remove('is-active');
    look.querySelector('.look__frame').style.transform = '';
    const meta = look.querySelector('.look__meta');
    if (!meta) return;
    meta.style.opacity = '';
    meta.style.transform = '';
    meta.style.width = '';
  });
}

function canScrollSideways(delta) {
  const r = track.getBoundingClientRect();
  if (r.top < 0 || r.bottom > window.innerHeight) return false;
  const max = track.scrollWidth - track.clientWidth;
  if (delta < 0) return track.scrollLeft > 0;
  return track.scrollLeft < max - 1;
}

function getStartY() {
  if (getView() !== 'horizontal') return 0;
  const header = document.querySelector('.header');
  return Math.max(0, section.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0));
}

function initWheel() {
  track.addEventListener('wheel', (e) => {
    if (getView() !== 'horizontal') return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (!canScrollSideways(e.deltaY)) return;
    e.preventDefault();
    e.stopPropagation();
    track.scrollLeft += e.deltaY;
  }, { passive: false });
}

function initSwipeSound() {
  let lastLook = null;
  track.addEventListener('scroll', () => {
    if (getView() !== 'horizontal' || hasHover()) return;
    const look = getCentredLook();
    if (look === lastLook) return;
    if (lastLook) haptic('swipe');
    lastLook = look;
  }, { passive: true });
}

function getCentredLook() {
  const looks = getLooks();
  const horizontal = getView() === 'horizontal';
  const centre = horizontal ? track.getBoundingClientRect().left + 16 : window.innerHeight / 2;
  let best = looks[0];
  let bestDist = Infinity;
  looks.forEach((look) => {
    const r = look.getBoundingClientRect();
    const dist = horizontal ? Math.abs(r.left - centre) : Math.abs(r.top + r.height / 2 - centre);
    if (dist < bestDist) {
      bestDist = dist;
      best = look;
    }
  });
  return best;
}

function killReveal() {
  revealTweens.forEach((tween) => {
    if (tween.scrollTrigger) tween.scrollTrigger.kill();
    tween.kill();
  });
  revealTweens = [];
}

function setView(next) {
  section.dataset.view = next;
  clearActive();
  resetMeta();
  syncFilmRunway();
}

function getScreenView() {
  return isMobile() ? 'vertical' : 'horizontal';
}

function syncViewToScreen() {
  const next = getScreenView();
  if (getView() === next) return;
  killReveal();
  gsap.set(getLooks(), { clearProps: 'opacity,transform' });
  track.scrollLeft = 0;
  setView(next);
  ScrollTrigger.refresh();
  jumpTo(0);
  updateActive();
}

export function getActiveCollection() {
  return activeCollection;
}

export function setCollectionFilter(name) {
  if (!track) return;
  activeCollection = name || null;
  killReveal();

  const all = Array.from(track.querySelectorAll('.look'));
  all.forEach((look) => {
    look.hidden = Boolean(activeCollection) && look.dataset.collection !== activeCollection;
  });
  const visible = getLooks();
  window.dispatchEvent(new CustomEvent('nabl-filter', { detail: activeCollection }));
  syncFilmRunway();

  gsap.killTweensOf(all);
  gsap.set(all, { clearProps: 'opacity,transform' });
  clearActive();
  resetMeta();
  track.scrollLeft = 0;
  ScrollTrigger.refresh();
  jumpTo(getStartY());
  updateActive();

  if (prefersReducedMotion()) return;
  const from = getView() === 'horizontal' ? { x: 40, y: 0 } : { x: 0, y: 40 };
  gsap.fromTo(visible, { opacity: 0, x: from.x, y: from.y }, {
    opacity: 1,
    x: 0,
    y: 0,
    duration: CONFIG.durationIn,
    ease: CONFIG.ease,
    stagger: CONFIG.stagger,
    overwrite: 'auto',
    onComplete: () => {
      gsap.set(visible, { clearProps: 'transform' });
    },
  });
}

export function initReveal() {
  if (!track || prefersReducedMotion()) return;
  const looks = getLooks().slice(1);

  looks.forEach((look) => {
    if (look.getBoundingClientRect().top < window.innerHeight) return;
    revealTweens.push(gsap.fromTo(look, { opacity: 0, y: CONFIG.revealY }, {
      opacity: 1,
      y: 0,
      duration: 1,
      ease: CONFIG.ease,
      scrollTrigger: {
        trigger: look,
        start: 'top 92%',
        once: true,
      },
    }));
  });
}

export async function initCollection() {
  section = document.querySelector('.collection');
  if (!section) return [];
  track = section.querySelector('.collection__looks');

  const data = await fetchProducts();
  if (!data || !data.products) return [];

  if (data.film) track.appendChild(createFilmLook(data.film));

  data.products.forEach((product, i) => {
    track.appendChild(createLook(product, i));
  });

  setView(getScreenView());

  initMetaHover();
  initWheel();
  initSwipeSound();
  updateActive();
  window.addEventListener('scroll', requestActive, { passive: true });
  window.addEventListener('resize', requestActive);
  window.addEventListener('resize', syncViewToScreen);

  const sources = data.products.map((p) => getImageSrc(p.imageKey));
  return data.film ? [getImageSrc(data.film.poster)].concat(sources) : sources;
}
