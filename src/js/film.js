import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';
import { getImageSrc, getVideoSrc } from './utils/data.js';

const CONFIG = {
  visibleShare: 0.05,
};

let video = null;
let isVisible = false;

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

  const host = el.querySelector('.look__film');
  video = el.querySelector('.look__video');
  if (!prefersReducedMotion()) {
    gsap.to(el.querySelector('.look__scroll-hint-arrow'), { y: 8, duration: 0.9, ease: 'sine.inOut', repeat: -1, yoyo: true });
  }
  host.style.backgroundImage = 'url("' + getImageSrc(data.poster) + '")';
  video.muted = true;

  const observer = new IntersectionObserver((entries) => {
    isVisible = entries[0].isIntersecting;
    syncPlayback();
  }, { threshold: CONFIG.visibleShare });
  observer.observe(host);

  document.addEventListener('visibilitychange', syncPlayback);

  return el;
}
