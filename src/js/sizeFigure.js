import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';
import { getImageSrc } from './utils/data.js';

const CONFIG = {
  fadeDuration: 0.3,
  ease: 'power2.out',
};

const VIEWS = [
  { id: 'front', label: 'Front', image: 'size-figure-front', alt: 'Front of the body with the head, neck, chest, waist, hip, thigh, knee and ankle measurements marked' },
  { id: 'back', label: 'Back', image: 'size-figure-back', alt: 'Back of the body with the shoulder, bicep and bottom measurements marked' },
  { id: 'legs', label: 'Legs', image: 'size-figure-legs', alt: 'Lower body with the wrist, shorts length, outseam and inseam measurements marked' },
];

let root = null;
let image = null;
let activeView = null;

function getViewById(id) {
  return VIEWS.find((view) => view.id === id) || VIEWS[0];
}

function renderChips() {
  root.querySelector('.size-figure__views').innerHTML = VIEWS.map((view) => {
    const isActive = view.id === activeView;
    return '<button type="button" class="size-guide__chip' + (isActive ? ' selected' : '') + '" data-figure-view="' + view.id + '" aria-pressed="' + isActive + '">' + view.label + '</button>';
  }).join('');
}

export function setSizeFigureView(id) {
  if (!root) return;
  const view = getViewById(id);
  if (view.id === activeView) return;
  activeView = view.id;
  renderChips();

  image.src = getImageSrc(view.image);
  image.alt = view.alt;
  if (prefersReducedMotion()) return;
  gsap.fromTo(image, { opacity: 0 }, { opacity: 1, duration: CONFIG.fadeDuration, ease: CONFIG.ease, overwrite: 'auto' });
}

export function createSizeFigure() {
  root = document.createElement('div');
  root.className = 'size-figure';
  root.innerHTML = [
    '<div class="size-figure__stage">',
      '<img class="size-figure__img" width="620" height="1080" decoding="async" alt="" />',
    '</div>',
    '<div class="size-figure__bar">',
      '<span class="size-guide__label">Where to measure</span>',
      '<div class="size-guide__options size-figure__views"></div>',
    '</div>',
  ].join('');

  image = root.querySelector('.size-figure__img');

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-figure-view]');
    if (!btn) return;
    setSizeFigureView(btn.dataset.figureView);
    root.querySelector('[data-figure-view="' + activeView + '"]').focus();
  });

  return root;
}
