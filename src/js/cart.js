import gsap from 'gsap';
import { isMobile, formatPrice, prefersReducedMotion } from './utils/dom.js';
import { fetchProducts, getProductById, getImageSrc } from './utils/data.js';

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
let root = null;
let backdrop = null;
let sheet = null;
let isOpen = false;
let returnFocusEl = null;
let didPadBody = false;

function isValidItem(item) {
  return Boolean(item) && typeof item.id === 'string' && Number.isInteger(item.qty) && item.qty > 0;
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

function getVariantLabel(item) {
  const parts = [];
  if (item.size) parts.push('Size ' + item.size);
  if (item.color) parts.push(item.color);
  return parts.join(' · ');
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

function getPhoneDigits() {
  return String(catalog.phone || '').replace(/\D/g, '');
}

function buildOrderMessage() {
  const lines = items.map((item, index) => {
    const product = getProductById(catalog, item.id);
    const variant = [item.size ? 'Size ' + item.size : '', item.color].filter(Boolean).join(', ');
    const price = getLinePrice(item, product);
    return (index + 1) + '. ' + product.name + (variant ? ' (' + variant + ')' : '') + ' x ' + item.qty + (price ? ' - ' + price : '');
  });

  const message = ['Hello House of Nabl, I would like to order:', '', lines.join('\n')];
  if (getSubtotal()) message.push('', 'Subtotal: ' + formatSubtotal());
  return message.join('\n');
}

function getOrderLink() {
  return 'https://wa.me/' + getPhoneDigits() + '?text=' + encodeURIComponent(buildOrderMessage());
}

function renderItem(item, index) {
  const product = getProductById(catalog, item.id);
  const variant = getVariantLabel(item);

  return [
    '<li class="cart__item" data-index="' + index + '">',
      '<img class="cart__thumb" src="' + getImageSrc(product.imageKey) + '" alt="" />',
      '<div class="cart__info">',
        '<p class="cart__collection">' + product.collection + '</p>',
        '<h3 class="cart__name">' + product.name + '</h3>',
        variant ? '<p class="cart__variant">' + variant + '</p>' : '',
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
  sheet.querySelector('.cart__note').hidden = !getSubtotal() || !hasUnpricedItems();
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

function buildShell() {
  const phone = catalog.phone || '';

  root = document.createElement('div');
  root.className = 'cart';
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('data-lenis-prevent', '');

  root.innerHTML = [
    '<div class="cart__backdrop"></div>',
    '<div class="cart__sheet" role="dialog" aria-modal="true" aria-labelledby="cart-title">',
      '<div class="cart__head">',
        '<div>',
          '<p class="cart__eyebrow">Cart</p>',
          '<h2 class="cart__title" id="cart-title">Your selection</h2>',
        '</div>',
        '<button type="button" class="cart__close">Close</button>',
      '</div>',
      '<div class="cart__empty">',
        '<p class="cart__text">Your cart is empty. Open a piece and choose a size to add it here.</p>',
        '<button type="button" class="cart__continue">Continue browsing</button>',
      '</div>',
      '<ul class="cart__list"></ul>',
      '<div class="cart__foot">',
        '<div class="cart__subtotal">',
          '<span class="cart__label">Subtotal</span>',
          '<span class="cart__subtotal-value"></span>',
        '</div>',
        '<p class="cart__text cart__note">Pieces without a price are quoted when we confirm your order.</p>',
        '<p class="cart__text">Checkout opens WhatsApp with your order. We confirm availability, delivery and payment there.</p>',
        '<a class="cart__checkout" target="_blank" rel="noopener noreferrer"><span>Order on WhatsApp</span><span aria-hidden="true">→</span></a>',
        '<p class="cart__text cart__help">Prefer to talk? <a href="tel:' + phone.replace(/\s/g, '') + '">Call ' + phone + '</a></p>',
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
  root.querySelector('.cart__continue').addEventListener('click', closeCart);

  sheet.addEventListener('click', (e) => {
    const row = e.target.closest('.cart__item');
    if (!row) return;
    const index = Number(row.dataset.index);

    const qtyBtn = e.target.closest('[data-qty]');
    if (qtyBtn) {
      changeQty(index, Number(qtyBtn.dataset.qty));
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
  if (!isOpen || !sheet) return;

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

export function addToCart(id, size, color) {
  const existing = items.find((item) => item.id === id && item.size === size && item.color === color);
  if (existing) {
    existing.qty = Math.min(CONFIG.maxQty, existing.qty + 1);
  } else {
    items.push({ id, size, color, qty: 1 });
  }
  saveItems();
  showAdded();
}

export async function openCart(trigger) {
  if (isOpen) return;
  isOpen = true;

  if (!catalog) catalog = await fetchProducts();
  if (!catalog) {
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

  window.addEventListener('keydown', onKeydown, true);
}
