import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';
import { fetchSizeGuide, getImageSrc } from './utils/data.js';

const CONFIG = {
  durationOpen: 0.45,
  durationClose: 0.3,
  easeOpen: 'power3.out',
  easeClose: 'power2.inOut',
  offsetY: 24,
  fadeDuration: 0.3,
};

let root = null;
let backdrop = null;
let sheet = null;
let guide = null;
let isOpen = false;
let returnFocusEl = null;
let didPadBody = false;
let activeView = null;

function getView(id) {
  if (!guide) return null;
  return guide.views.find((view) => view.id === id) || guide.views[0];
}

function renderChips(view) {
  return guide.views.map((item) => {
    const isActive = item.id === view.id;
    return '<button type="button" class="size-guide__chip' + (isActive ? ' selected' : '') + '" data-view="' + item.id + '" aria-pressed="' + isActive + '">' + item.label + '</button>';
  }).join('');
}

function renderMeasure(view) {
  const items = view.measure.map((step) => {
    return '<li class="size-guide__measure-item"><span class="size-guide__label">' + step.label + '</span><span class="size-guide__value">' + step.text + '</span></li>';
  }).join('');

  return [
    '<div class="size-guide__section">',
      '<h3 class="size-guide__heading">What to measure: ' + view.label.toLowerCase() + '</h3>',
      '<ol class="size-guide__measure">' + items + '</ol>',
    '</div>',
  ].join('');
}

function getMessageLink() {
  const lines = ['Hello House of Nabl, here are my measurements (inches / cm):', ''];
  guide.views.forEach((view) => {
    view.measure.forEach((step) => {
      lines.push(step.label + ': ');
    });
  });
  return 'https://wa.me/' + guide.phone.replace(/\D/g, '') + '?text=' + encodeURIComponent(lines.join('\n'));
}

function renderContent(animate) {
  const view = getView(activeView);
  if (!view) return;
  activeView = view.id;

  sheet.querySelector('[data-options="view"]').innerHTML = renderChips(view);
  sheet.querySelector('.size-guide__content').innerHTML = renderMeasure(view);

  const image = sheet.querySelector('.size-figure__img');
  image.src = getImageSrc(view.image);
  image.alt = view.alt;
  if (!animate || prefersReducedMotion()) return;
  gsap.fromTo(image, { opacity: 0 }, { opacity: 1, duration: CONFIG.fadeDuration, ease: CONFIG.easeOpen, overwrite: 'auto' });
}

function buildShell() {
  root = document.createElement('div');
  root.className = 'size-guide';
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('data-lenis-prevent', '');

  root.innerHTML = [
    '<div class="size-guide__backdrop"></div>',
    '<div class="size-guide__sheet" role="dialog" aria-modal="true" aria-labelledby="size-guide-title">',
      '<div class="size-guide__head">',
        '<div>',
          '<p class="size-guide__eyebrow">Measurement guide</p>',
          '<h2 class="size-guide__title" id="size-guide-title">Made to your measure</h2>',
        '</div>',
        '<button type="button" class="size-guide__close">Back</button>',
      '</div>',
      '<p class="size-guide__intro">' + guide.intro + '</p>',
      '<div class="size-figure">',
        '<div class="size-figure__bar">',
          '<span class="size-guide__label">Where to measure</span>',
          '<div class="size-guide__options" data-options="view"></div>',
        '</div>',
        '<div class="size-figure__stage">',
          '<img class="size-figure__img" width="620" height="1080" decoding="async" alt="" />',
        '</div>',
      '</div>',
      '<div class="size-guide__content"></div>',
      '<div class="size-guide__section">',
        '<span class="size-guide__label">Before you measure</span>',
        '<p class="size-guide__value">' + guide.tips + '</p>',
      '</div>',
      '<a class="size-guide__send" href="' + getMessageLink() + '" target="_blank" rel="noopener noreferrer">Send measurements on WhatsApp</a>',
      '<div class="size-guide__section size-guide__help">',
        '<span class="size-guide__label">Need help?</span>',
        '<p class="size-guide__value">' + guide.help + ' <a href="tel:' + guide.phone + '">' + guide.phoneLabel + '</a></p>',
      '</div>',
    '</div>',
  ].join('');

  document.body.appendChild(root);

  backdrop = root.querySelector('.size-guide__backdrop');
  sheet = root.querySelector('.size-guide__sheet');

  gsap.set(backdrop, { opacity: 0 });
  gsap.set(sheet, { opacity: 0, y: CONFIG.offsetY });
  root.style.visibility = 'hidden';

  backdrop.addEventListener('click', closeSizeGuide);
  root.querySelector('.size-guide__close').addEventListener('click', closeSizeGuide);

  sheet.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-view]');
    if (!viewBtn || viewBtn.dataset.view === activeView) return;
    activeView = viewBtn.dataset.view;
    renderContent(true);
    sheet.querySelector('[data-view="' + activeView + '"]').focus();
  });
}

function lockPage() {
  const body = document.body;
  didPadBody = !body.classList.contains('focus-active');
  if (didPadBody) {
    body.style.paddingRight = (window.innerWidth - document.documentElement.clientWidth) + 'px';
  }
  body.classList.add('size-guide-open');
}

function unlockPage() {
  document.body.classList.remove('size-guide-open');
  if (didPadBody) document.body.style.paddingRight = '';
  didPadBody = false;
}

function getFocusables() {
  return Array.from(sheet.querySelectorAll('button, a[href], [tabindex="0"]')).filter((el) => {
    return !el.closest('[hidden]');
  });
}

function onKeydown(e) {
  if (!isOpen) return;

  if (e.key === 'Escape') {
    e.stopPropagation();
    closeSizeGuide();
    return;
  }

  if (e.key !== 'Tab') return;
  const focusables = getFocusables();
  if (!focusables.length) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

function getReturnTarget(trigger) {
  if (trigger && trigger.closest('.mobile-menu')) return document.querySelector('.header__menu-btn');
  return trigger;
}

export async function openSizeGuide(categoryId, trigger) {
  if (isOpen) return;

  if (!guide) {
    guide = await fetchSizeGuide();
    if (!guide) return;
    buildShell();
  }

  returnFocusEl = getReturnTarget(trigger);
  activeView = (categoryId && guide.shortcuts[categoryId]) || categoryId || activeView || guide.views[0].id;
  renderContent(false);
  isOpen = true;

  root.setAttribute('aria-hidden', 'false');
  root.style.visibility = 'visible';
  sheet.scrollTop = 0;
  lockPage();

  root.querySelector('.size-guide__close').focus();

  if (prefersReducedMotion()) {
    gsap.set(backdrop, { opacity: 1 });
    gsap.set(sheet, { opacity: 1, y: 0 });
    return;
  }

  gsap.to(backdrop, { opacity: 1, duration: CONFIG.durationOpen, ease: CONFIG.easeOpen, overwrite: 'auto' });
  gsap.to(sheet, {
    opacity: 1,
    y: 0,
    duration: CONFIG.durationOpen,
    ease: CONFIG.easeOpen,
    delay: isMobile() ? 0 : 0.05,
    overwrite: 'auto',
  });
}

export function closeSizeGuide() {
  if (!isOpen) return;
  isOpen = false;

  root.setAttribute('aria-hidden', 'true');
  unlockPage();
  if (returnFocusEl) returnFocusEl.focus();
  returnFocusEl = null;

  if (prefersReducedMotion()) {
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(sheet, { opacity: 0, y: CONFIG.offsetY });
    root.style.visibility = 'hidden';
    return;
  }

  gsap.to(backdrop, { opacity: 0, duration: CONFIG.durationClose, ease: CONFIG.easeClose, overwrite: 'auto' });
  gsap.to(sheet, {
    opacity: 0,
    y: CONFIG.offsetY,
    duration: CONFIG.durationClose,
    ease: CONFIG.easeClose,
    overwrite: 'auto',
    onComplete: () => {
      if (!isOpen) root.style.visibility = 'hidden';
    },
  });
}

export function initSizeGuide() {
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-size-guide]');
    if (!trigger) return;
    openSizeGuide(trigger.dataset.sizeGuide || null, trigger);
  });

  window.addEventListener('keydown', onKeydown, true);
}
