import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';
import { getImageSrc, getVideoSrc } from './utils/data.js';
import { jumpTo } from './smoothScroll.js';

const CONFIG = {
  introHold: 5,
  introWait: 6000,
  durationIn: 0.6,
  durationShrink: 1.1,
  easeShrink: 'expo.inOut',
  visibleShare: 0.35,
  runwayShare: 0.6,
  durationReveal: 0.6,
  hintFade: 5,
  veil: 'rgba(250, 250, 249, 0.35)',
  veilBlur: 'blur(12px)',
  brand: 'House of Nabl',
  captionDelay: 0.5,
  captionGap: 0.8,
  captionOut: 0.7,
};

let video = null;
let host = null;
let title = '';
let hint = null;
let isIntro = false;
let isVisible = false;
let runwayTicking = false;

function playQuietly(el) {
  const attempt = el.play();
  if (attempt) attempt.catch(() => {});
}

function syncPlayback() {
  if (!video || isIntro) return;
  if (isVisible && !prefersReducedMotion() && !document.hidden) {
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
  title = data.title || '';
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

function waitForVideo() {
  return new Promise((resolve) => {
    if (video.readyState >= 3) {
      resolve(true);
      return;
    }
    const timer = setTimeout(() => resolve(false), CONFIG.introWait);
    video.addEventListener('canplay', () => {
      clearTimeout(timer);
      resolve(true);
    }, { once: true });
    video.addEventListener('error', () => {
      clearTimeout(timer);
      resolve(false);
    }, { once: true });
  });
}

function getScreenFit() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (isMobile()) return { left: 0, top: 0, width: vw, height: vh };

  const aspect = (video.videoWidth || 9) / (video.videoHeight || 16);

  let height = vh;
  let width = vh * aspect;
  if (width > vw) {
    width = vw;
    height = vw / aspect;
  }
  return { left: (vw - width) / 2, top: (vh - height) / 2, width, height };
}

function createCaption() {
  const el = document.createElement('div');
  el.className = 'loader__caption';
  el.innerHTML = '<span class="loader__caption-brand">' + CONFIG.brand + '</span><span class="loader__caption-line">' + title + '</span>';

  const parts = el.querySelectorAll('span');
  gsap.set(parts, { opacity: 0, y: 10 });
  gsap.to(parts, {
    opacity: 1,
    y: 0,
    duration: 0.8,
    ease: 'power3.out',
    delay: CONFIG.captionDelay,
    stagger: CONFIG.captionGap,
  });
  gsap.to(el, {
    opacity: 0,
    duration: CONFIG.captionOut,
    ease: 'power2.in',
    delay: CONFIG.introHold - CONFIG.captionOut,
  });
  return el;
}

function shrinkIntoPlace(loader, stage) {
  return new Promise((resolve) => {
    document.body.classList.remove('is-loading');
    jumpTo(0);

    const to = host.getBoundingClientRect();

    gsap.set(stage, getScreenFit());
    gsap.to(stage, {
      left: to.left,
      top: to.top,
      width: to.width,
      height: to.height,
      duration: CONFIG.durationShrink,
      ease: CONFIG.easeShrink,
    });
    gsap.to(loader, {
      backgroundColor: 'rgba(250, 250, 249, 0)',
      backdropFilter: 'blur(0px)',
      webkitBackdropFilter: 'blur(0px)',
      duration: CONFIG.durationShrink,
      ease: CONFIG.easeShrink,
      onComplete: () => {
        host.appendChild(video);
        loader.remove();
        isIntro = false;
        syncPlayback();
        resolve();
      },
    });
  });
}

function revealInPlace(loader) {
  return new Promise((resolve) => {
    document.body.classList.remove('is-loading');
    jumpTo(0);
    syncFilmRunway();
    isIntro = false;
    video.currentTime = 0;
    playQuietly(video);

    gsap.to(loader, {
      opacity: 0,
      duration: CONFIG.durationReveal,
      ease: 'power2.out',
      onComplete: () => {
        loader.remove();
        syncPlayback();
        resolve();
      },
    });
  });
}

export async function runFilmIntro() {
  const loader = document.querySelector('.loader');
  if (!loader || !video || prefersReducedMotion()) return false;

  isIntro = true;
  video.pause();
  gsap.set(loader.querySelectorAll('.loader__frame, .loader__count'), { opacity: 0 });

  const ready = await waitForVideo();
  if (!ready) {
    gsap.set(loader.querySelectorAll('.loader__frame, .loader__count'), { clearProps: 'opacity' });
    isIntro = false;
    syncPlayback();
    return false;
  }

  if (isMobile()) {
    await revealInPlace(loader);
    return true;
  }

  const stage = document.createElement('div');
  stage.className = 'loader__film';
  gsap.set(stage, { opacity: 0 });
  gsap.set(stage, getScreenFit());
  loader.appendChild(stage);
  stage.appendChild(video);
  stage.appendChild(createCaption());

  video.currentTime = 0;
  playQuietly(video);

  gsap.to(loader.querySelector('.loader__brand'), { opacity: 0, duration: 0.3, ease: 'power2.out' });
  gsap.to(stage, { opacity: 1, duration: CONFIG.durationIn, ease: 'power2.out' });
  gsap.set(loader, { backdropFilter: CONFIG.veilBlur, webkitBackdropFilter: CONFIG.veilBlur });
  gsap.to(loader, { backgroundColor: CONFIG.veil, duration: CONFIG.durationIn, ease: 'power2.out' });

  await new Promise((resolve) => gsap.delayedCall(CONFIG.introHold, resolve));
  await shrinkIntoPlace(loader, stage);
  return true;
}
