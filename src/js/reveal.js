import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';

const CONFIG = {
  rise: 20,
  durationIn: 1.2,
  durationOut: 0.6,
  stagger: 0.09,
  easeIn: 'power2.out',
  easeOut: 'power1.inOut',
  edge: 0.08,
};

const shown = new WeakSet();
const pending = new Set();
let observer = null;

function waitForImage(el) {
  const image = el.matches('img') ? el : el.querySelector('img');
  if (!image || image.complete) return Promise.resolve();
  return new Promise((resolve) => {
    image.addEventListener('load', resolve, { once: true });
    image.addEventListener('error', resolve, { once: true });
  });
}

function fadeIn(el, delay) {
  shown.add(el);
  waitForImage(el).then(() => {
    if (!shown.has(el)) return;
    gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: CONFIG.durationIn,
      delay,
      ease: CONFIG.easeIn,
      overwrite: true,
      clearProps: 'opacity,transform',
    });
  });
}

function fadeOut(el) {
  if (el.contains(document.activeElement)) return;
  shown.delete(el);
  gsap.to(el, {
    opacity: 0,
    y: CONFIG.rise,
    duration: CONFIG.durationOut,
    ease: CONFIG.easeOut,
    overwrite: true,
  });
}

function hasLeftForward(entry) {
  const { width, top, left } = entry.boundingClientRect;
  return width > 0 && (top >= window.innerHeight * (1 - CONFIG.edge) || left >= window.innerWidth);
}

function onCross(entries) {
  const arriving = entries.filter((entry) => entry.isIntersecting && !shown.has(entry.target));
  arriving.forEach((entry, i) => fadeIn(entry.target, i * CONFIG.stagger));
  entries.forEach((entry) => {
    if (!entry.isIntersecting && shown.has(entry.target) && hasLeftForward(entry)) fadeOut(entry.target);
  });
}

export function reveal(targets) {
  if (prefersReducedMotion()) return;
  Array.from(targets).forEach((el) => {
    shown.delete(el);
    gsap.killTweensOf(el);
    gsap.set(el, { opacity: 0, y: CONFIG.rise });
    pending.add(el);
    if (!observer) return;
    observer.unobserve(el);
    observer.observe(el);
  });
}

export function startReveal() {
  if (observer || prefersReducedMotion()) return;
  observer = new IntersectionObserver(onCross, { rootMargin: '0px 0px -' + CONFIG.edge * 100 + '% 0px' });
  pending.forEach((el) => observer.observe(el));
}
