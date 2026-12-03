import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';
import { jumpTo } from './smoothScroll.js';

const CONFIG = {
  minDuration: 3.2,
  maxWait: 8000,
  flashInterval: 0.24,
  countEase: 'power1.out',
  hold: 0.25,
  durationExpand: 0.9,
  easeExpand: 'expo.inOut',
  durationFade: 0.45,
};

function preload(sources, onEach) {
  return Promise.all(sources.map((src) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { onEach(src, true); resolve(); };
    img.onerror = () => { onEach(src, false); resolve(); };
    img.src = src;
  })));
}

function formatCount(n) {
  return String(Math.round(n)).padStart(3, '0');
}

function finish(loader) {
  loader.remove();
  document.body.classList.remove('is-loading');
}

function expandIntoPage(loader, frame, flash) {
  const firstImg = document.querySelector('.look__img, .look__video');
  const brand = loader.querySelector('.loader__brand');
  const count = loader.querySelector('.loader__count');

  return new Promise((resolve) => {
    if (!firstImg) {
      gsap.to(loader, { opacity: 0, duration: CONFIG.durationFade, onComplete: () => { finish(loader); resolve(); } });
      return;
    }

    flash.src = firstImg.getAttribute('poster') || firstImg.getAttribute('src');
    document.body.classList.remove('is-loading');
    jumpTo(0);

    const from = frame.getBoundingClientRect();
    const to = firstImg.getBoundingClientRect();

    gsap.to([brand, count], { opacity: 0, duration: 0.3, ease: 'power2.out' });
    gsap.set(frame, { position: 'fixed', left: from.left, top: from.top, width: from.width, height: from.height, margin: 0 });
    gsap.to(frame, {
      left: to.left,
      top: to.top,
      width: to.width,
      height: to.height,
      duration: CONFIG.durationExpand,
      ease: CONFIG.easeExpand,
    });
    gsap.to(loader, {
      backgroundColor: 'rgba(250, 250, 249, 0)',
      duration: CONFIG.durationExpand,
      ease: CONFIG.easeExpand,
      onComplete: () => {
        finish(loader);
        resolve();
      },
    });
  });
}

export function runLoader(sources) {
  const loader = document.querySelector('.loader');
  if (!loader) return Promise.resolve();

  const frame = loader.querySelector('.loader__frame');
  const flash = loader.querySelector('.loader__img');
  const count = loader.querySelector('.loader__count');

  if (!sources.length || prefersReducedMotion()) {
    return preload(sources.slice(0, 3), () => {}).then(() => {
      gsap.to(loader, { opacity: 0, duration: 0.3, onComplete: () => finish(loader) });
    });
  }

  const loaded = [];
  const counter = { value: 0 };
  let target = 0;
  let flashIndex = 0;

  const flashTimer = gsap.delayedCall(CONFIG.flashInterval, function tick() {
    if (loaded.length) {
      flash.src = loaded[flashIndex % loaded.length];
      flashIndex++;
    }
    flashTimer.restart(true);
  });

  const started = performance.now();

  function setTarget(value) {
    target = value;
    const elapsed = (performance.now() - started) / 1000;
    const remaining = Math.max(CONFIG.minDuration - elapsed, 0.35);
    gsap.to(counter, {
      value: target,
      duration: remaining,
      ease: CONFIG.countEase,
      overwrite: 'auto',
      onUpdate: () => { count.textContent = formatCount(counter.value); },
    });
  }

  let done = 0;
  const all = preload(sources, (src, ok) => {
    done++;
    if (ok) loaded.push(src);
    setTarget((done / sources.length) * 100);
  });

  const timeout = new Promise((resolve) => setTimeout(resolve, CONFIG.maxWait));

  return Promise.race([all, timeout]).then(() => new Promise((resolve) => {
    setTarget(100);
    gsap.delayedCall(0.05, function waitForCount() {
      if (counter.value < 99.5) {
        gsap.delayedCall(0.05, waitForCount);
        return;
      }
      count.textContent = '100';
      gsap.delayedCall(CONFIG.hold, () => {
        flashTimer.kill();
        expandIntoPage(loader, frame, flash).then(resolve);
      });
    });
  }));
}
