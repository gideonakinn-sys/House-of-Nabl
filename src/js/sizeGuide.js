import gsap from 'gsap';
import { BACK_ICON, prefersReducedMotion } from './utils/dom.js';
import { closeLayer, openLayer } from './layers.js';
import { fetchSizeGuide, getImageSrc } from './utils/data.js';

const CONFIG = {
  durationOpen: 0.45,
  durationClose: 0.3,
  easeOpen: 'power3.out',
  easeClose: 'power2.inOut',
  offsetY: 24,
  fadeDuration: 0.3,
  zoomDuration: 0.9,
  zoomEase: 'power3.inOut',
  maxScale: 1.9,
  imageWidth: 620,
  imageHeight: 1080,
};

const ICONS = {
  whatsapp: '<svg class="footer__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>',
};

let root = null;
let sheet = null;
let guide = null;
let isOpen = false;
let returnFocusEl = null;
let didPadBody = false;
let activeView = null;
let activePart = null;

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

function renderCards(view) {
  return view.measure.map((step) => [
    '<li>',
      '<button type="button" class="size-guide__card" data-part="' + step.id + '" aria-pressed="false">',
        '<span class="size-guide__card-title">' + step.label + '</span>',
        '<span class="size-guide__card-text">' + step.text + '</span>',
      '</button>',
    '</li>',
  ].join('')).join('');
}

function moveFigure(isInstant) {
  const view = getView(activeView);
  const stage = sheet.querySelector('.size-figure__stage');
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  if (!view || !width || !height) return;

  const part = view.measure.find((step) => step.id === activePart);
  const [x, y, w, h] = part ? part.box : view.box;
  const fit = Math.min(width / CONFIG.imageWidth, height / CONFIG.imageHeight);
  const scale = Math.min(width / w, height / h, CONFIG.maxScale) / fit;
  const centerX = (width - CONFIG.imageWidth * fit) / 2 + (x + w / 2) * fit;
  const centerY = (height - CONFIG.imageHeight * fit) / 2 + (y + h / 2) * fit;

  gsap.to(sheet.querySelector('.size-figure__img'), {
    x: width / 2 - centerX * scale,
    y: height / 2 - centerY * scale,
    scale,
    duration: isInstant || prefersReducedMotion() ? 0 : CONFIG.zoomDuration,
    ease: CONFIG.zoomEase,
    overwrite: 'auto',
  });
}

function selectPart(id) {
  activePart = id;
  sheet.querySelectorAll('.size-guide__card').forEach((card) => {
    card.setAttribute('aria-pressed', String(card.dataset.part === id));
  });
  sheet.querySelector('.size-figure__whole').hidden = !id;
  moveFigure(false);
}

function showWholeBody() {
  const card = sheet.querySelector('[data-part="' + activePart + '"]');
  selectPart(null);
  if (card) card.focus({ preventScroll: true });
}

function renderContent(animate) {
  const view = getView(activeView);
  if (!view) return;
  activeView = view.id;
  activePart = null;

  sheet.querySelector('[data-options="view"]').innerHTML = renderChips(view);
  sheet.querySelector('.size-guide__cards').innerHTML = renderCards(view);
  sheet.querySelector('.size-figure__whole').hidden = true;
  sheet.querySelector('.size-guide__body').scrollTop = 0;

  const image = sheet.querySelector('.size-figure__img');
  image.src = getImageSrc(view.image);
  image.alt = view.alt;
  moveFigure(true);
  if (!animate || prefersReducedMotion()) return;
  gsap.fromTo(image, { opacity: 0 }, { opacity: 1, duration: CONFIG.fadeDuration, ease: CONFIG.easeOpen, overwrite: 'auto' });
}

function buildShell() {
  root = document.createElement('div');
  root.className = 'size-guide';
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('data-lenis-prevent', '');

  root.innerHTML = [
    '<div class="size-guide__sheet" role="dialog" aria-modal="true" aria-labelledby="size-guide-title">',
      '<div class="size-guide__main">',
        '<div class="size-figure">',
          '<div class="size-figure__bar">',
            '<button type="button" class="back-btn size-guide__close" aria-label="Back">' + BACK_ICON + '</button>',
            '<div class="size-figure__views">',
              '<span class="size-guide__label" id="size-guide-views">Where to measure</span>',
              '<div class="size-guide__options" role="group" aria-labelledby="size-guide-views" data-options="view"></div>',
            '</div>',
          '</div>',
          '<div class="size-figure__stage">',
            '<img class="size-figure__img" width="620" height="1080" decoding="async" alt="" />',
            '<button type="button" class="size-figure__whole" hidden>See whole body</button>',
          '</div>',
        '</div>',
        '<div class="size-guide__body">',
          '<h2 class="size-guide__title" id="size-guide-title">Measurement guide</h2>',
          '<div class="size-guide__tip">',
            '<h3 class="size-guide__heading">Before you measure</h3>',
            '<p class="size-guide__value">' + guide.tips + '</p>',
          '</div>',
          '<h3 class="size-guide__heading">What to measure</h3>',
          '<ul class="size-guide__cards"></ul>',
        '</div>',
      '</div>',
      '<div class="size-guide__help">',
        '<p>' + guide.help + '</p>',
        '<a href="https://wa.me/' + guide.whatsapp + '" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp: ' + guide.whatsappLabel + '">' + ICONS.whatsapp + guide.whatsappLabel + '</a>',
      '</div>',
    '</div>',
  ].join('');

  document.body.appendChild(root);

  sheet = root.querySelector('.size-guide__sheet');

  gsap.set(sheet, { opacity: 0, y: CONFIG.offsetY });
  root.style.visibility = 'hidden';

  root.querySelector('.size-guide__close').addEventListener('click', closeSizeGuide);

  root.querySelector('.size-figure__whole').addEventListener('click', showWholeBody);
  new ResizeObserver(() => moveFigure(true)).observe(root.querySelector('.size-figure__stage'));

  sheet.addEventListener('click', (e) => {
    const card = e.target.closest('[data-part]');
    if (card) {
      selectPart(card.dataset.part === activePart ? null : card.dataset.part);
      return;
    }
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
    if (activePart) showWholeBody(); else closeSizeGuide();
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
  lockPage();
  openLayer(closeSizeGuide);

  root.querySelector('.size-guide__close').focus();

  if (prefersReducedMotion()) {
    gsap.set(sheet, { opacity: 1, y: 0 });
    return;
  }

  gsap.to(sheet, {
    opacity: 1,
    y: 0,
    duration: CONFIG.durationOpen,
    ease: CONFIG.easeOpen,
    overwrite: 'auto',
  });
}

export function closeSizeGuide() {
  if (!isOpen) return;
  isOpen = false;
  closeLayer(closeSizeGuide);

  root.setAttribute('aria-hidden', 'true');
  unlockPage();
  if (returnFocusEl) returnFocusEl.focus();
  returnFocusEl = null;

  if (prefersReducedMotion()) {
    gsap.set(sheet, { opacity: 0, y: CONFIG.offsetY });
    root.style.visibility = 'hidden';
    return;
  }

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
