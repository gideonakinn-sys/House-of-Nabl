import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';
import { fetchProducts, getImageSrc } from './utils/data.js';
import { getActiveCollection, setCollectionFilter } from './collection.js';

const CONFIG = {
  durationOpen: 0.5,
  durationClose: 0.3,
  easeOpen: 'power3.out',
  easeClose: 'power2.inOut',
  itemOffsetY: 28,
  itemStagger: 0.06,
  previewFade: 0.25,
  allLabel: 'All pieces',
  buttonLabel: 'Collection',
};

let root = null;
let previewImg = null;
let groups = [];
let isOpen = false;
let returnFocusEl = null;
let previewKey = null;

function groupProducts(products) {
  const map = new Map();
  products.forEach((p) => {
    if (!map.has(p.collection)) map.set(p.collection, []);
    map.get(p.collection).push(p);
  });
  const list = Array.from(map, ([name, items]) => ({ name, items }));
  return [{ name: null, items: products }].concat(list);
}

function formatCount(n) {
  return String(n).padStart(2, '0');
}

function renderItems() {
  const current = getActiveCollection();
  return groups.map((g) => {
    const label = g.name || CONFIG.allLabel;
    const isCurrent = (g.name || null) === current;
    return [
      '<li>',
        '<button type="button" class="collections__item' + (isCurrent ? ' is-current' : '') + '" data-collection="' + (g.name || '') + '" aria-pressed="' + isCurrent + '">',
          '<span class="collections__name">' + label + '</span>',
          '<span class="collections__count">' + formatCount(g.items.length) + '</span>',
        '</button>',
      '</li>',
    ].join('');
  }).join('');
}

function showPreview(name) {
  const key = name || '';
  if (key === previewKey) return;
  previewKey = key;
  const group = groups.find((g) => (g.name || '') === key);
  if (!group || !group.items.length) return;
  const src = getImageSrc(group.items[0].imageKey);

  if (prefersReducedMotion()) {
    previewImg.src = src;
    return;
  }
  gsap.to(previewImg, {
    opacity: 0,
    duration: CONFIG.previewFade,
    ease: 'power2.out',
    overwrite: 'auto',
    onComplete: () => {
      previewImg.src = src;
      gsap.to(previewImg, { opacity: 1, duration: CONFIG.previewFade, ease: 'power2.out' });
    },
  });
}

function updateTriggers() {
  const current = getActiveCollection();
  document.querySelectorAll('.header__collection').forEach((btn) => {
    btn.textContent = current || CONFIG.buttonLabel;
    btn.setAttribute('aria-label', current ? 'Collection: ' + current + '. Change collection' : 'Browse collections');
  });
}

function buildShell() {
  root = document.createElement('div');
  root.className = 'collections';
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('data-lenis-prevent', '');
  root.innerHTML = [
    '<div class="collections__panel" role="dialog" aria-modal="true" aria-labelledby="collections-title">',
      '<div class="collections__head">',
        '<p class="collections__eyebrow" id="collections-title">Collections</p>',
        '<button type="button" class="collections__close">Close</button>',
      '</div>',
      '<ul class="collections__list"></ul>',
      '<div class="collections__preview" aria-hidden="true"><img class="collections__img" alt="" /></div>',
    '</div>',
  ].join('');
  document.body.appendChild(root);

  previewImg = root.querySelector('.collections__img');
  gsap.set(root, { autoAlpha: 0 });

  root.querySelector('.collections__close').addEventListener('click', closeCollections);

  const list = root.querySelector('.collections__list');
  list.addEventListener('pointerover', (e) => {
    const item = e.target.closest('.collections__item');
    if (item) showPreview(item.dataset.collection);
  });
  list.addEventListener('focusin', (e) => {
    const item = e.target.closest('.collections__item');
    if (item) showPreview(item.dataset.collection);
  });
  list.addEventListener('click', (e) => {
    const item = e.target.closest('.collections__item');
    if (!item) return;
    setCollectionFilter(item.dataset.collection || null);
    updateTriggers();
    closeCollections();
  });
}

function getFocusables() {
  return Array.from(root.querySelectorAll('button'));
}

function onKeydown(e) {
  if (!isOpen) return;
  if (e.key === 'Escape') {
    e.stopPropagation();
    closeCollections();
    return;
  }
  if (e.key !== 'Tab') return;
  const focusables = getFocusables();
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

export async function openCollections(trigger) {
  if (isOpen || document.body.classList.contains('focus-active')) return;

  if (!root) {
    const data = await fetchProducts();
    if (!data || !data.products) return;
    groups = groupProducts(data.products);
    buildShell();
  }

  isOpen = true;
  returnFocusEl = getReturnTarget(trigger);
  root.querySelector('.collections__list').innerHTML = renderItems();
  previewKey = null;
  showPreview(getActiveCollection());

  root.setAttribute('aria-hidden', 'false');
  document.body.classList.add('collections-open');

  const current = root.querySelector('.collections__item.is-current') || root.querySelector('.collections__item');
  const items = root.querySelectorAll('.collections__list li');

  if (prefersReducedMotion()) {
    gsap.set(root, { autoAlpha: 1 });
    current.focus();
    return;
  }

  gsap.set(root, { visibility: 'visible' });
  gsap.to(root, { opacity: 1, duration: CONFIG.durationOpen, ease: CONFIG.easeOpen, overwrite: 'auto' });
  gsap.fromTo(items, { opacity: 0, y: CONFIG.itemOffsetY }, {
    opacity: 1,
    y: 0,
    duration: CONFIG.durationOpen,
    ease: CONFIG.easeOpen,
    stagger: CONFIG.itemStagger,
    delay: 0.08,
    overwrite: 'auto',
  });
  current.focus({ preventScroll: true });
}

export function closeCollections() {
  if (!isOpen) return;
  isOpen = false;
  root.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('collections-open');
  if (returnFocusEl) returnFocusEl.focus({ preventScroll: true });
  returnFocusEl = null;

  if (prefersReducedMotion()) {
    gsap.set(root, { autoAlpha: 0 });
    return;
  }
  gsap.to(root, { autoAlpha: 0, duration: CONFIG.durationClose, ease: CONFIG.easeClose, overwrite: 'auto' });
}

export function initCollectionMenu() {
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-collection-menu]');
    if (!trigger) return;
    openCollections(trigger);
  });
  window.addEventListener('keydown', onKeydown, true);
}
