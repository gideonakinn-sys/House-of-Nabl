import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';
import { fetchProducts, getImageSrc } from './utils/data.js';
import { jumpTo } from './smoothScroll.js';
import { getHashTarget } from './nav.js';
import { getLinkedOutfit, getSavedScroll } from './layers.js';

const CONFIG = {
  maxWait: 6000,
  stackWait: 4000,
  preloadCount: 4,
  easeIntro: 'power3.out',
  easeMove: 'power3.inOut',
  enterY: 500,
  durationEnter: 0.4,
  durationStack: 0.75,
  durationSpread: 0.8,
  durationOpen: 1,
  durationOut: 0.35,
  hold: 0.1,
  holdLogo: 0.45,
  flipStep: 0.14,
  stackScale: 0.15,
  stackY: 20,
  spreadY: 110,
  durationSkip: 0.4,
  logo: import.meta.env.BASE_URL + 'img/nabl-logo.png',
  seenKey: 'nabl-intro-seen',
};

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function preload(sources) {
  return Promise.all(sources.map((src) => new Promise((resolve) => {
    const img = new Image();
    img.onload = resolve;
    img.onerror = resolve;
    img.src = src;
  })));
}

function buildStage(loader, intro) {
  loader.innerHTML = [
    '<div class="loader__stack">',
      intro.images.map((key) => '<img class="loader__img" src="' + getImageSrc(key) + '" alt="" />').join(''),
    '</div>',
    '<div class="loader__brand"><span class="logo logo--full loader__logo"></span></div>',
  ].join('');
}

function getOpenings(data) {
  const { open } = data.intro;
  if (isMobile()) return [{ key: open.film, image: data.film.poster, target: document.querySelector('.look__film') }];
  const panels = document.querySelectorAll('.hero-split__panel');
  return [
    { key: open.left, image: data.hero.left.image, target: panels[0] },
    { key: open.right, image: data.hero.right.image, target: panels[1] },
  ];
}

function buildDoors(loader, data) {
  const thumbs = loader.querySelectorAll('.loader__img');
  return getOpenings(data).filter(({ key, target }) => target && data.intro.images.includes(key)).map(({ key, image, target }) => {
    const el = document.createElement('div');
    el.className = 'loader__door';
    el.innerHTML = '<img class="loader__door-img" src="' + getImageSrc(image) + '" alt="" />';
    const photo = el.firstElementChild;
    const media = target.querySelector('.hero-split__media');
    if (media) {
      photo.style.objectPosition = window.getComputedStyle(media).objectPosition;
      gsap.set(photo, { scale: gsap.getProperty(media, 'scale') });
    }
    loader.appendChild(el);
    return { el, photo, target, thumb: thumbs[data.intro.images.indexOf(key)] };
  });
}

function getBox(el) {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { x: left, y: top, width, height };
}

function getSpreadY(index, count) {
  return (index - (count - 1) / 2) * CONFIG.spreadY;
}

function playStack(loader) {
  const stack = loader.querySelector('.loader__stack');
  const images = Array.from(loader.querySelectorAll('.loader__img'));
  const logo = loader.querySelector('.loader__logo');

  return new Promise((resolve) => {
    const timeline = gsap.timeline({ onComplete: resolve });

    gsap.set(logo, { rotateX: 90, opacity: 0, transformPerspective: 1000, transformOrigin: '50% 100%' });
    timeline.fromTo(stack, { yPercent: CONFIG.enterY, opacity: 0 }, { yPercent: 0, opacity: 1, duration: CONFIG.durationEnter, ease: CONFIG.easeIntro });
    timeline.to(logo, { rotateX: 0, opacity: 1, duration: 0.6, ease: CONFIG.easeIntro }, 0.25);

    images.forEach((image, i) => {
      timeline.set(image, { zIndex: i + 1 }, i * CONFIG.flipStep);
    });

    timeline.to(images, {
      scale: (i) => 1 + i * CONFIG.stackScale,
      yPercent: (i) => -i * CONFIG.stackY,
      duration: CONFIG.durationStack,
      stagger: { each: 0.01, from: 'end' },
      ease: CONFIG.easeMove,
    }, (images.length - 1) * CONFIG.flipStep);

    timeline.to(images, {
      scale: 1,
      yPercent: (i) => getSpreadY(i, images.length),
      duration: CONFIG.durationSpread,
      stagger: { each: 0.01, from: 'end' },
      ease: CONFIG.easeMove,
    }, '+=' + CONFIG.holdLogo);
    timeline.to(logo, { rotateX: 90, opacity: 0, transformOrigin: '50% 0%', duration: 0.3, ease: CONFIG.easeIntro }, '<');
  });
}

function openDoors(loader, doors) {
  const images = Array.from(loader.querySelectorAll('.loader__img'));
  const others = images.filter((image) => !doors.some((door) => door.thumb === image));

  return new Promise((resolve) => {
    const timeline = gsap.timeline({ onComplete: resolve });
    timeline.to(others, { opacity: 0, duration: 0.45, ease: 'power2.out' }, 0);

    doors.forEach(({ el, target, thumb }) => {
      gsap.set(el, { ...getBox(thumb), visibility: 'visible' });
      gsap.set(thumb, { opacity: 0 });
      timeline.to(el, { ...getBox(target), duration: CONFIG.durationOpen, ease: CONFIG.easeMove }, 0);
    });
  });
}

async function showStill(loader, ready) {
  const images = loader.querySelectorAll('.loader__img');
  gsap.set(images, { yPercent: (i) => getSpreadY(i, images.length) });
  await ready;
  await wait(800);
}

function fadeIntoPage(loader, duration) {
  return new Promise((resolve) => {
    document.body.classList.remove('is-loading');
    const target = getHashTarget();
    const saved = getSavedScroll();
    const top = target ? target.getBoundingClientRect().top + window.scrollY : 0;
    jumpTo(saved === null ? top : saved);
    gsap.to(loader, {
      opacity: 0,
      duration,
      ease: 'power2.inOut',
      onComplete: () => {
        loader.remove();
        resolve();
      },
    });
  });
}

export async function runLoader(sources) {
  const loader = document.querySelector('.loader');
  if (!loader) return;
  const data = await fetchProducts();
  const isReplay = new URLSearchParams(window.location.search).has('intro');
  const isSeen = window.sessionStorage.getItem(CONFIG.seenKey) && !isReplay;
  window.sessionStorage.setItem(CONFIG.seenKey, '1');
  if (isSeen || getHashTarget() || getLinkedOutfit() || !data || !data.intro) {
    await fadeIntoPage(loader, CONFIG.durationSkip);
    return;
  }

  buildStage(loader, data.intro);
  const doors = buildDoors(loader, data);
  const decoded = doors.map(({ photo }) => photo.decode().catch(() => {}));
  const ready = Promise.race([Promise.all([preload(sources.slice(0, CONFIG.preloadCount)), ...decoded]), wait(CONFIG.maxWait)]);
  const stack = Promise.race([preload(data.intro.images.map(getImageSrc).concat(CONFIG.logo)), wait(CONFIG.stackWait)]);

  await stack;
  loader.classList.add('is-ready');

  if (prefersReducedMotion()) {
    await showStill(loader, ready);
    await fadeIntoPage(loader, 0.3);
    return;
  }

  await playStack(loader);
  jumpTo(0);
  await Promise.all([ready, wait(CONFIG.hold * 1000)]);
  await openDoors(loader, doors);
  await fadeIntoPage(loader, CONFIG.durationOut);
}
