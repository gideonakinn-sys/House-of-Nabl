import { isMobile } from './utils/dom.js';
import { syncFilmRunway } from './film.js';
import { reveal } from './reveal.js';

let about = null;
let header = null;
let hero = null;
let home = null;
let inkTicking = false;

function place() {
  const film = document.querySelector('.collection__looks .look--film');
  if (isMobile() && film) {
    if (about.previousElementSibling !== film) film.after(about);
  } else if (about.parentElement !== home.parentElement) {
    home.after(about);
  }
  syncFilmRunway();
  syncHeaderInk();
}

function syncHeaderInk() {
  inkTicking = false;
  if (!header) return;
  const line = header.offsetHeight / 2;
  const film = document.querySelector('.look__film');
  const isUnder = [hero, about, film].some((section) => {
    if (!section) return false;
    const r = section.getBoundingClientRect();
    return r.top <= line && r.bottom >= line;
  });
  header.classList.toggle('is-on-dark', isUnder);
  header.classList.toggle('is-solid', about.getBoundingClientRect().bottom < line);
}

function requestInk() {
  if (inkTicking) return;
  inkTicking = true;
  requestAnimationFrame(syncHeaderInk);
}

export function initAbout() {
  about = document.querySelector('.about');
  if (!about) return;
  header = document.querySelector('.header');
  hero = document.querySelector('.hero-split');

  home = document.createElement('span');
  home.hidden = true;
  about.before(home);

  place();
  reveal(about.querySelectorAll('[data-reveal]'));

  window.addEventListener('resize', place);
  window.addEventListener('scroll', requestInk, { passive: true });
}
