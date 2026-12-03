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
};

let video = null;
let host = null;
let isIntro = false;
let isVisible = false;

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

export function createFilmLook(data) {
  const el = document.createElement('article');
  el.className = 'look look--film';
  el.innerHTML = [
    '<div class="look__frame">',
      '<div class="look__film" role="img" aria-label="House of Nabl film: ' + data.title + '">',
        '<video class="look__video" src="' + getFilmSrc(data) + '" poster="' + getImageSrc(data.poster) + '" width="720" height="1280" muted loop playsinline preload="auto" tabindex="-1" aria-hidden="true"></video>',
      '</div>',
    '</div>',
    '<div class="look__meta">',
      '<p class="look__collection">' + data.label + '</p>',
      '<h2 class="look__name">' + data.title + '</h2>',
      '<p class="look__price">' + data.duration + '</p>',
    '</div>',
  ].join('');

  host = el.querySelector('.look__film');
  video = el.querySelector('.look__video');
  video.muted = true;

  const observer = new IntersectionObserver((entries) => {
    isVisible = entries[0].isIntersecting;
    syncPlayback();
  }, { threshold: CONFIG.visibleShare });
  observer.observe(host);

  document.addEventListener('visibilitychange', syncPlayback);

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
  const aspect = (video.videoWidth || 9) / (video.videoHeight || 16);

  let height = vh;
  let width = vh * aspect;
  if (width > vw) {
    width = vw;
    height = vw / aspect;
  }
  return { left: (vw - width) / 2, top: (vh - height) / 2, width, height };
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

  const stage = document.createElement('div');
  stage.className = 'loader__film';
  gsap.set(stage, { opacity: 0 });
  gsap.set(stage, getScreenFit());
  loader.appendChild(stage);
  stage.appendChild(video);

  video.currentTime = 0;
  playQuietly(video);

  gsap.to(loader.querySelector('.loader__brand'), { opacity: 0, duration: 0.3, ease: 'power2.out' });
  gsap.to(stage, { opacity: 1, duration: CONFIG.durationIn, ease: 'power2.out' });

  await new Promise((resolve) => gsap.delayedCall(CONFIG.introHold, resolve));
  await shrinkIntoPlace(loader, stage);
  return true;
}
