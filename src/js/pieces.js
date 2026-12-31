import { formatPrice } from './utils/dom.js';
import { fetchProducts, getCollectionUrl, getImageSrc, getProductById, getShownCollection } from './utils/data.js';
import { jumpTo } from './smoothScroll.js';
import { getLinkedOutfit, setPageUrl } from './layers.js';
import { reveal } from './reveal.js';

const CONFIG = {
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
  }));
}

function createTab(tab) {
  return [
    '<a class="pieces__tab" href="' + getCollectionUrl(data, tab.name) + '" data-show="' + (tab.name || '') + '">',
      tab.label,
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
  reveal(items);
}

function onCollectionLinkClick(e) {
  const link = e.target.closest('a[href]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (link.origin !== window.location.origin || link.pathname !== window.location.pathname || link.hash) return;
  e.preventDefault();
  if (link.href === window.location.href) return;
  setPageUrl(link.href);
  show(getShownCollection(data, link.search));
  jumpTo(0);
}

function getStartCollection() {
  const shown = getShownCollection(data);
  const linked = getProductById(data, getLinkedOutfit());
  if (!linked || !shown || linked.collection === shown) return shown;
  setPageUrl(getCollectionUrl(data, null));
  return null;
}

export async function initPieces() {
  root = document.querySelector('.pieces');
  if (!root) return;

  data = await fetchProducts();
  if (!data || !data.products) return;

  root.querySelector('.pieces__tabs').innerHTML = buildTabs().map(createTab).join('');
  root.querySelector('.pieces__grid').innerHTML = data.products.map(createPiece).join('');
  document.addEventListener('click', onCollectionLinkClick);
  reveal(root.querySelectorAll('.pieces__title, .pieces__tabs'));
  show(getStartCollection());
}
