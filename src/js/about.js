import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';

const CONFIG = {
  durationIn: 0.9,
  stagger: 0.1,
  rise: 32,
  ease: 'power3.out',
  visibleShare: 0.2,
};

let about = null;
let header = null;
let home = null;
let isFiltered = false;
let inkTicking = false;

function place() {
  const film = document.querySelector('.collection__looks .look--film');
  if (isMobile() && film) {
    if (about.previousElementSibling !== film) film.after(about);
  } else if (about.parentElement !== home.parentElement) {
    home.after(about);
  }
  about.hidden = isMobile() && isFiltered;
  syncHeaderInk();
}

function syncHeaderInk() {
  inkTicking = false;
  if (!header) return;
  const line = header.offsetHeight / 2;
  const r = about.getBoundingClientRect();
  header.classList.toggle('is-on-dark', !about.hidden && r.top <= line && r.bottom >= line);
}

function requestInk() {
  if (inkTicking) return;
  inkTicking = true;
  requestAnimationFrame(syncHeaderInk);
}

function initReveal() {
  if (prefersReducedMotion()) return;
  const items = about.querySelectorAll('[data-reveal]');
  gsap.set(items, { opacity: 0, y: CONFIG.rise });

  const observer = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    gsap.to(items, {
      opacity: 1,
      y: 0,
      duration: CONFIG.durationIn,
      ease: CONFIG.ease,
      stagger: CONFIG.stagger,
      overwrite: 'auto',
    });
  }, { threshold: CONFIG.visibleShare });
  observer.observe(about);
}

export function initAbout() {
  about = document.querySelector('.about');
  if (!about) return;
  header = document.querySelector('.header');

  home = document.createElement('span');
  home.hidden = true;
  about.before(home);

  place();
  initReveal();

  window.addEventListener('resize', place);
  window.addEventListener('scroll', requestInk, { passive: true });
  window.addEventListener('nabl-filter', (e) => {
    isFiltered = Boolean(e.detail);
    place();
  });
}
