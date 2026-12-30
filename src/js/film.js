import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';
import { getImageSrc, getVideoSrc } from './utils/data.js';

const CONFIG = {
  visibleShare: 0.35,
  runwayShare: 0.6,
  hintFade: 5,
};

let video = null;
let host = null;
let hint = null;
let isVisible = false;
let runwayTicking = false;

function playQuietly(el) {
  const attempt = el.play();
  if (attempt) attempt.catch(() => {});
}

export function syncPlayback() {
  if (!video) return;
  const isLoading = document.body.classList.contains('is-loading');
  if (isVisible && !isLoading && !prefersReducedMotion() && !document.hidden) {
    playQuietly(video);
  } else {
    video.pause();
  }
}

function getFilmSrc(data) {
  if (isMobile() || !data.videoLarge) return getVideoSrc(data.video);
  return getVideoSrc(data.videoLarge);
}

function isRunway(look) {
  const section = look.closest('.collection');
  return isMobile() && !look.hidden && Boolean(section) && section.dataset.view === 'vertical';
}

export function syncFilmRunway() {
  runwayTicking = false;
  if (!host) return;
  const look = host.closest('.look');
  if (!look) return;

  if (!isRunway(look)) {
    look.classList.remove('is-runway');
    look.style.removeProperty('--film-runway');
    gsap.set(host, { clearProps: 'left,top,width,height' });
    return;
  }

  look.classList.add('is-runway');
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const frame = look.querySelector('.look__frame').getBoundingClientRect();
  const distance = Math.max(vh * CONFIG.runwayShare, vh - frame.height);
  const t = Math.min(Math.max(window.scrollY / distance, 0), 1);
  const p = t * t * (3 - 2 * t);

  look.style.setProperty('--film-runway', distance + 'px');
  host.style.left = (-frame.left * (1 - p)) + 'px';
  host.style.top = (-frame.top * (1 - p)) + 'px';
  host.style.width = (vw + (frame.width - vw) * p) + 'px';
  host.style.height = (vh + (frame.height - vh) * p) + 'px';
  hint.style.opacity = String(Math.max(0, 1 - t * CONFIG.hintFade));
}

function requestRunway() {
  if (runwayTicking) return;
  runwayTicking = true;
  requestAnimationFrame(syncFilmRunway);
}

export function createFilmLook(data) {
  const el = document.createElement('article');
  el.className = 'look look--film';
  el.innerHTML = [
    '<div class="look__frame">',
      '<div class="look__film" role="img" aria-label="House of Nabl film: ' + data.title + '">',
        '<span class="look__scroll-hint" aria-hidden="true"><span class="look__scroll-hint-label">Scroll</span><svg class="look__scroll-hint-arrow" viewBox="0 0 16 24"><path d="M8 2v19M2 15l6 6 6-6" /></svg></span>',
        '<video class="look__video" src="' + getFilmSrc(data) + '" poster="' + getImageSrc(data.poster) + '" width="720" height="1280" muted loop playsinline preload="auto" tabindex="-1" aria-hidden="true"></video>',
      '</div>',
    '</div>',
  ].join('');

  host = el.querySelector('.look__film');
  video = el.querySelector('.look__video');
  hint = el.querySelector('.look__scroll-hint');
  if (!prefersReducedMotion()) {
    gsap.to(hint.querySelector('.look__scroll-hint-arrow'), { y: 8, duration: 0.9, ease: 'sine.inOut', repeat: -1, yoyo: true });
  }
  host.style.backgroundImage = 'url("' + getImageSrc(data.poster) + '")';
  video.muted = true;

  const observer = new IntersectionObserver((entries) => {
    isVisible = entries[0].isIntersecting;
    syncPlayback();
  }, { threshold: CONFIG.visibleShare });
  observer.observe(host);

  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('scroll', requestRunway, { passive: true });
  window.addEventListener('resize', requestRunway);

  return el;
}
