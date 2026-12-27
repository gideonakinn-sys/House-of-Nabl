import gsap from 'gsap';
import { formatPrice, prefersReducedMotion } from './utils/dom.js';
import { fetchProducts, getCollectionUrl, getImageSrc, getShownCollection } from './utils/data.js';
import { jumpTo } from './smoothScroll.js';

const CONFIG = {
  durationIn: 0.7,
  rise: 32,
  stagger: { amount: 0.3 },
  ease: 'power3.out',
  allLabel: 'All pieces',
  eagerCount: 4,
};

let root = null;
let data = null;

function buildTabs() {
  const names = Array.from(new Set(data.products.map((p) => p.collection).filter(Boolean)));
  const others = names.filter((name) => name !== data.featured);
  return [data.featured, null].concat(others).map((name) => ({
    name,
    label: name || CONFIG.allLabel,
    count: data.products.filter((p) => !name || p.collection === name).length,
  }));
}

function createTab(tab) {
  return [
    '<a class="pieces__tab" href="' + getCollectionUrl(data, tab.name) + '" data-show="' + (tab.name || '') + '">',
      tab.label + ' <span class="pieces__count">' + String(tab.count).padStart(2, '0') + '</span>',
    '</a>',
  ].join('');
}

function createPiece(product, index) {
  return [
    '<article class="pieces__item" data-collection="' + (product.collection || '') + '">',
      '<div class="look__frame pieces__frame">',
        '<img class="look__img" src="' + getImageSrc(product.imageKey) + '" alt="' + product.name + '" data-product-id="' + product.id + '"' + (index >= CONFIG.eagerCount ? ' loading="lazy"' : '') + ' decoding="async" />',
      '</div>',
      '<h2 class="look__name pieces__name">' + product.name + '</h2>',
      product.collection ? '<p class="look__collection pieces__collection">' + product.collection + '</p>' : '',
      product.price ? '<p class="look__price">' + formatPrice(product.price) + '</p>' : '',
    '</article>',
  ].join('');
}

function show(name) {
  const label = name || CONFIG.allLabel;
  root.querySelector('.pieces__title').textContent = label;
  document.title = label + ' \u2014 Nabl';

  root.querySelectorAll('.pieces__tab').forEach((tab) => {
    if (tab.dataset.show === (name || '')) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });

  root.querySelector('.pieces__grid').classList.toggle('is-single', Boolean(name));

  const items = Array.from(root.querySelectorAll('.pieces__item'));
  items.forEach((item) => {
    item.hidden = Boolean(name) && item.dataset.collection !== name;
  });
  if (prefersReducedMotion()) return;
  gsap.killTweensOf(items);
  gsap.fromTo(items.filter((item) => !item.hidden), { opacity: 0, y: CONFIG.rise }, {
    opacity: 1,
    y: 0,
    duration: CONFIG.durationIn,
    ease: CONFIG.ease,
    stagger: CONFIG.stagger,
    clearProps: 'opacity,transform',
  });
}

function onTabClick(e) {
  const tab = e.target.closest('.pieces__tab');
  if (!tab || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  if (tab.hasAttribute('aria-current')) return;
  window.history.pushState(null, '', tab.href);
  show(getShownCollection(data));
  jumpTo(0);
}

export async function initPieces() {
  root = document.querySelector('.pieces');
  if (!root) return;

  data = await fetchProducts();
  if (!data || !data.products) return;

  root.querySelector('.pieces__tabs').innerHTML = buildTabs().map(createTab).join('');
  root.querySelector('.pieces__grid').innerHTML = data.products.map(createPiece).join('');
  root.querySelector('.pieces__tabs').addEventListener('click', onTabClick);
  window.addEventListener('popstate', () => show(getShownCollection(data)));
  show(getShownCollection(data));
}
