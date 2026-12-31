import gsap from 'gsap';
import { BACK_ICON, isMobile, formatPrice, prefersReducedMotion, escapeHtml } from './utils/dom.js';
import { fetchProducts, fetchSizeGuide, getProductById, getImageSrc } from './utils/data.js';
import { buildMeasurementLines, countSkipped, getMeasures } from './measure/measures.js';
import { openMeasure } from './measure/index.js';
import { closeLayer, leavePage, openLayer } from './layers.js';
import { playAdded } from './addedFlight.js';

const CONFIG = {
  storageKey: 'nabl-cart',
  maxQty: 10,
  addedHold: 5,
  durationOpen: 0.45,
  durationClose: 0.3,
  easeOpen: 'power3.out',
  easeClose: 'power2.inOut',
  offsetX: 24,
};

let items = [];
let addedTimer = null;
let catalog = null;
let guide = null;
let root = null;
let backdrop = null;
let sheet = null;
let isOpen = false;
let returnFocusEl = null;
let didPadBody = false;

function isValidItem(item) {
  return Boolean(item) && typeof item.id === 'string' && Number.isInteger(item.qty) && item.qty > 0 && Boolean(item.measurements) && Boolean(item.measurements.values);
}

function loadItems() {
  const raw = window.localStorage.getItem(CONFIG.storageKey);
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(isValidItem);
}

function saveItems() {
  window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(items));
}

function getCount() {
  return items.reduce((sum, item) => sum + item.qty, 0);
}

function updateCartCount() {
  const el = document.querySelector('.header__cart');
  if (!el) return;
  if (el.classList.contains('is-added')) {
    el.setAttribute('aria-label', 'Cart (' + getCount() + ')');
    return;
  }
  el.removeAttribute('aria-label');
  el.textContent = 'Cart (' + getCount() + ')';
}

function showAdded() {
  const el = document.querySelector('.header__cart');
  if (!el) return;
  el.classList.add('is-added');
  el.textContent = 'Added to cart';
  el.setAttribute('aria-label', 'Cart (' + getCount() + ')');
  if (addedTimer) addedTimer.kill();
  addedTimer = gsap.delayedCall(CONFIG.addedHold, () => {
    el.classList.remove('is-added');
    updateCartCount();
  });
}

function pruneItems() {
  const known = items.filter((item) => getProductById(catalog, item.id));
  if (known.length === items.length) return;
  items = known;
  saveItems();
  updateCartCount();
}

function getLinePrice(item, product) {
  if (!product.price) return formatPrice(null);
  return formatPrice(product.price * item.qty);
}

function getSubtotal() {
  return items.reduce((sum, item) => {
    const product = getProductById(catalog, item.id);
    return sum + (product && product.price ? product.price * item.qty : 0);
  }, 0);
}

function hasUnpricedItems() {
  return items.some((item) => {
    const product = getProductById(catalog, item.id);
    return product && !product.price;
  });
}

function formatSubtotal() {
  const subtotal = getSubtotal();
  if (!subtotal) return '';
  return formatPrice(subtotal) + (hasUnpricedItems() ? ' +' : '');
}

function getWhatsappNumber() {
  return catalog.whatsapp;
}

function getMeasurementKey(measurements) {
  return JSON.stringify([measurements.unit, measurements.values]);
}

function isSamePerson(group, outfit, { unit, values }) {
  if (group.unit !== unit) return false;
  const needed = group.outfits.flatMap((entry) => getMeasures(guide, entry).map((measure) => measure.id));
  return getMeasures(guide, outfit).every(({ id }) => !needed.includes(id) || group.values[id] === values[id]);
}

function groupByMeasurements() {
  const groups = [];
  items.forEach((item, index) => {
    const { unit, values } = item.measurements;
    const outfit = getProductById(catalog, item.id);
    let group = groups.find((entry) => isSamePerson(entry, outfit, item.measurements));
    if (!group) {
      group = { unit, values: {}, outfits: [], numbers: [] };
      groups.push(group);
    }
    Object.assign(group.values, values);
    group.outfits.push(outfit);
    group.numbers.push(index + 1);
  });
  return groups;
}

function getSwatch(item, product) {
  return product.colors.concat(catalog.palette).find((c) => c.name === item.color);
}

function renderColour(item, product) {
  if (!item.color) return '';
  const swatch = getSwatch(item, product);
  if (!swatch) return '<p class="cart__variant">Colour: ' + escapeHtml(item.color) + '</p>';
  return '<p class="cart__variant"><span class="cart__swatch" style="background-color: ' + swatch.hex + '" aria-hidden="true"></span>' + swatch.name + '</p>';
}

function buildItemLines(item, index) {
  const product = getProductById(catalog, item.id);
  const price = getLinePrice(item, product);
  const lines = ['*' + (index + 1) + '. ' + product.name + '*'];
  if (item.color) lines.push('Colour: ' + item.color + (getSwatch(item, product) ? '' : ' (custom colour)'));
  lines.push('Quantity: ' + item.qty);
  if (price) lines.push('Price: ' + price);
  return lines.join('\n');
}

function buildOrderMessage() {
  const message = ['Hello House of Nabl, I would like to place this order:', '', items.map(buildItemLines).join('\n\n')];
  if (getSubtotal()) message.push('', 'Subtotal: ' + formatSubtotal());

  groupByMeasurements().forEach((group, i, groups) => {
    const numbers = ' for item' + (group.numbers.length > 1 ? 's ' : ' ') + group.numbers.join(', ');
    message.push('', '*My measurements' + (groups.length > 1 ? numbers : '') + '*', buildMeasurementLines(guide, group.outfits, group).join('\n'));
  });
  message.push('', 'I would like to get the invoice for this order, please. Thank you.');
  return message.join('\n');
}

function getOrderLink() {
  return 'https://wa.me/' + getWhatsappNumber() + '?text=' + encodeURIComponent(buildOrderMessage());
}

function renderItem(item, index) {
  const product = getProductById(catalog, item.id);
  const skipped = countSkipped(guide, product, item.measurements);
  const note = skipped ? skipped + ' not added' : '';

  return [
    '<li class="cart__item" data-index="' + index + '">',
      '<img class="cart__thumb" src="' + getImageSrc(product.imageKey) + '" alt="" />',
      '<div class="cart__info">',
        '<h3 class="cart__name">' + product.name + '</h3>',
        renderColour(item, product),
        '<p class="cart__sizes">',
          '<button type="button" class="cart__measure" data-measure aria-label="Your measurements for ' + product.name + '">Your measurements</button>',
          note ? '<span class="cart__missing">' + note + '</span>' : '',
        '</p>',
        '<div class="cart__actions">',
          '<div class="cart__qty">',
            '<button type="button" class="cart__qty-btn" data-qty="-1" aria-label="Decrease quantity of ' + product.name + '"' + (item.qty <= 1 ? ' disabled' : '') + '>−</button>',
            '<span class="cart__qty-value" aria-label="Quantity">' + item.qty + '</span>',
            '<button type="button" class="cart__qty-btn" data-qty="1" aria-label="Increase quantity of ' + product.name + '"' + (item.qty >= CONFIG.maxQty ? ' disabled' : '') + '>+</button>',
          '</div>',
          '<button type="button" class="cart__remove" data-remove aria-label="Remove ' + product.name + '">Remove</button>',
        '</div>',
      '</div>',
      '<span class="cart__price">' + getLinePrice(item, product) + '</span>',
    '</li>',
  ].join('');
}

function render() {
  const isEmpty = items.length === 0;

  sheet.querySelector('.cart__empty').hidden = !isEmpty;
  sheet.querySelector('.cart__list').hidden = isEmpty;
  sheet.querySelector('.cart__foot').hidden = isEmpty;
  if (isEmpty) return;

  sheet.querySelector('.cart__list').innerHTML = items.map(renderItem).join('');
  sheet.querySelector('.cart__subtotal-value').textContent = formatSubtotal();
  sheet.querySelector('.cart__subtotal').hidden = !getSubtotal();
  sheet.querySelector('.cart__note').hidden = !getSubtotal();
  sheet.querySelector('.cart__checkout').href = getOrderLink();
}

function focusClose() {
  root.querySelector('.cart__close').focus();
}

function changeQty(index, delta) {
  const item = items[index];
  if (!item) return;
  item.qty = Math.max(1, Math.min(CONFIG.maxQty, item.qty + delta));
  saveItems();
  updateCartCount();
  render();

  const row = sheet.querySelector('.cart__item[data-index="' + index + '"]');
  const same = row.querySelector('[data-qty="' + delta + '"]');
  const other = row.querySelector('[data-qty="' + -delta + '"]');
  if (same.disabled) other.focus(); else same.focus();
}

function removeItem(index) {
  if (!items[index]) return;
  items.splice(index, 1);
  saveItems();
  updateCartCount();
  render();

  const next = sheet.querySelectorAll('.cart__remove')[Math.min(index, items.length - 1)];
  if (next) next.focus(); else focusClose();
}

function editMeasurements(index) {
  const item = items[index];
  const product = item && getProductById(catalog, item.id);
  if (!product) return;
  openMeasure({
    product,
    measurements: item.measurements,
    trigger: sheet.querySelector('.cart__item[data-index="' + index + '"] [data-measure]'),
    doneLabel: 'Save measurements',
    onDone: (measurements) => {
      item.measurements = measurements;
      saveItems();
      render();
      sheet.querySelector('.cart__item[data-index="' + index + '"] [data-measure]').focus();
    },
  });
}

function onContinue() {
  closeCart();
  if (!document.querySelector('.look__img')) leavePage(import.meta.env.BASE_URL + 'collection.html?show=all');
}

function buildShell() {
  root = document.createElement('div');
  root.className = 'cart';
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('data-lenis-prevent', '');

  root.innerHTML = [
    '<div class="cart__backdrop"></div>',
    '<div class="cart__sheet" role="dialog" aria-modal="true" aria-labelledby="cart-title">',
      '<div class="cart__head">',
        '<button type="button" class="back-btn cart__close" aria-label="Back">' + BACK_ICON + '</button>',
        '<h2 class="cart__title" id="cart-title">Your cart</h2>',
      '</div>',
      '<div class="cart__empty">',
        '<p class="cart__text">Your cart is empty. Open a piece and add your measurements to put it here.</p>',
        '<button type="button" class="cart__continue">Continue browsing</button>',
      '</div>',
      '<ul class="cart__list"></ul>',
      '<div class="cart__foot">',
        '<div class="cart__subtotal">',
          '<span class="cart__label">Subtotal</span>',
          '<span class="cart__subtotal-value"></span>',
        '</div>',
        '<p class="cart__text cart__note">These are starting prices. We confirm the final price before you pay.</p>',
        '<p class="cart__text">WhatsApp opens with your outfits, colours and measurements already written.</p>',
        '<a class="cart__checkout" target="_blank" rel="noopener noreferrer"><span>Place my order on WhatsApp</span><span aria-hidden="true">→</span></a>',
      '</div>',
    '</div>',
  ].join('');

  document.body.appendChild(root);

  backdrop = root.querySelector('.cart__backdrop');
  sheet = root.querySelector('.cart__sheet');

  gsap.set(backdrop, { opacity: 0 });
  gsap.set(sheet, { opacity: 0, x: CONFIG.offsetX });
  root.style.visibility = 'hidden';

  backdrop.addEventListener('click', closeCart);
  root.querySelector('.cart__close').addEventListener('click', closeCart);
  root.querySelector('.cart__continue').addEventListener('click', onContinue);

  sheet.addEventListener('click', (e) => {
    const row = e.target.closest('.cart__item');
    if (!row) return;
    const index = Number(row.dataset.index);

    const qtyBtn = e.target.closest('[data-qty]');
    if (qtyBtn) {
      changeQty(index, Number(qtyBtn.dataset.qty));
      return;
    }
    if (e.target.closest('[data-measure]')) {
      editMeasurements(index);
      return;
    }
    if (e.target.closest('[data-remove]')) removeItem(index);
  });
}

function lockPage() {
  const body = document.body;
  didPadBody = !body.classList.contains('focus-active');
  if (didPadBody) {
    body.style.paddingRight = (window.innerWidth - document.documentElement.clientWidth) + 'px';
  }
  body.classList.add('cart-open');
}

function unlockPage() {
  document.body.classList.remove('cart-open');
  if (didPadBody) document.body.style.paddingRight = '';
  didPadBody = false;
}

function getFocusables() {
  return Array.from(sheet.querySelectorAll('button:not([disabled]), a[href]')).filter((el) => {
    return !el.closest('[hidden]');
  });
}

function onKeydown(e) {
  if (!isOpen || !sheet || document.body.classList.contains('measure-open')) return;

  if (e.key === 'Escape') {
    e.stopPropagation();
    closeCart();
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

export function addToCart(id, color, measurements, flight) {
  const key = getMeasurementKey(measurements);
  const existing = items.find((item) => item.id === id && item.color === color && getMeasurementKey(item.measurements) === key);
  if (existing) {
    existing.qty = Math.min(CONFIG.maxQty, existing.qty + 1);
  } else {
    items.push({ id, color, qty: 1, measurements });
  }
  saveItems();
  playAdded({ ...flight, target: document.querySelector('.header__cart'), onLand: showAdded });
}

export async function openCart(trigger) {
  if (isOpen) return;
  isOpen = true;

  if (!catalog) catalog = await fetchProducts();
  if (!guide) guide = await fetchSizeGuide();
  if (!catalog || !guide) {
    isOpen = false;
    return;
  }
  if (!root) buildShell();

  returnFocusEl = trigger || null;
  pruneItems();
  render();

  root.setAttribute('aria-hidden', 'false');
  root.style.visibility = 'visible';
  sheet.querySelector('.cart__list').scrollTop = 0;
  lockPage();
  openLayer(closeCart);
  focusClose();

  if (prefersReducedMotion()) {
    gsap.set(backdrop, { opacity: 1 });
    gsap.set(sheet, { opacity: 1, x: 0 });
    return;
  }

  gsap.to(backdrop, { opacity: 1, duration: CONFIG.durationOpen, ease: CONFIG.easeOpen, overwrite: 'auto' });
  gsap.to(sheet, {
    opacity: 1,
    x: 0,
    duration: CONFIG.durationOpen,
    ease: CONFIG.easeOpen,
    delay: isMobile() ? 0 : 0.05,
    overwrite: 'auto',
  });
}

export function closeCart() {
  if (!isOpen || !root) return;
  isOpen = false;
  closeLayer(closeCart);

  root.setAttribute('aria-hidden', 'true');
  unlockPage();
  if (returnFocusEl) returnFocusEl.focus();
  returnFocusEl = null;

  if (prefersReducedMotion()) {
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(sheet, { opacity: 0, x: CONFIG.offsetX });
    root.style.visibility = 'hidden';
    return;
  }

  gsap.to(backdrop, { opacity: 0, duration: CONFIG.durationClose, ease: CONFIG.easeClose, overwrite: 'auto' });
  gsap.to(sheet, {
    opacity: 0,
    x: CONFIG.offsetX,
    duration: CONFIG.durationClose,
    ease: CONFIG.easeClose,
    overwrite: 'auto',
    onComplete: () => {
      if (!isOpen) root.style.visibility = 'hidden';
    },
  });
}

export function initCart() {
  items = loadItems();
  updateCartCount();

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-cart]');
    if (!trigger) return;
    openCart(trigger);
  });

  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    items = loadItems();
    updateCartCount();
  });

  window.addEventListener('keydown', onKeydown, true);
}
