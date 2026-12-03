import gsap from 'gsap';
import { isMobile, formatPrice } from '../utils/dom.js';
import { haptic } from '../utils/haptics.js';
import { addToCart } from '../cart.js';

const ADDED_HOLD = 5;

export function createPanel(product) {
  const el = document.createElement('div');
  el.className = 'hero__focus-panel';

  const sizesHTML = product.sizes.map((s, i) => {
    return '<button type="button" class="hero__focus-panel-size' + (i === 0 ? ' selected' : '') + '" aria-pressed="' + (i === 0) + '">' + s + '</button>';
  }).join('');

  const colorsHTML = product.colors.map((c, i) => {
    return '<button type="button" class="hero__focus-panel-color' + (i === 0 ? ' selected' : '') + '" style="background-color:' + c.hex + '" aria-pressed="' + (i === 0) + '" aria-label="' + c.name + '"></button>';
  }).join('');

  const sizeGuideHTML = product.sizeGuide && product.sizes.length > 1
    ? '<button type="button" class="hero__focus-panel-size-guide" data-size-guide="' + product.sizeGuide + '">Size guide</button>'
    : '';

  el.innerHTML = [
    '<p class="hero__focus-panel-collection">' + product.collection + '</p>',
    '<h2 class="hero__focus-panel-title" id="focus-panel-title">' + product.name + '</h2>',
    '<p class="hero__focus-panel-desc">' + product.description + '</p>',
    '<div class="hero__focus-panel-sizes">',
      '<div class="hero__focus-panel-size-head">',
        '<span class="hero__focus-panel-size-label">Size</span>',
        sizeGuideHTML,
      '</div>',
      '<div class="hero__focus-panel-size-options">' + sizesHTML + '</div>',
    '</div>',
    '<div class="hero__focus-panel-colors">',
      '<span class="hero__focus-panel-size-label">Colour</span>',
      '<div class="hero__focus-panel-color-options">' + colorsHTML + '</div>',
    '</div>',
    '<div class="hero__focus-panel-meta">',
      '<div class="hero__focus-panel-row"><span class="hero__focus-panel-label">Delivery</span><span class="hero__focus-panel-value">Ships within 2\u20133 business days.</span></div>',
    '</div>',
  ].join('');

  const sizesEl = el.querySelector('.hero__focus-panel-size-options');
  if (sizesEl) {
    sizesEl.addEventListener('click', (e) => {
      const target = e.target.closest('.hero__focus-panel-size');
      if (!target) return;
      sizesEl.querySelectorAll('.hero__focus-panel-size').forEach((s) => {
        s.classList.remove('selected');
        s.setAttribute('aria-pressed', 'false');
      });
      target.classList.add('selected');
      target.setAttribute('aria-pressed', 'true');
    });
  }

  const colorsEl = el.querySelector('.hero__focus-panel-color-options');
  if (colorsEl) {
    colorsEl.addEventListener('click', (e) => {
      const target = e.target.closest('.hero__focus-panel-color');
      if (!target) return;
      colorsEl.querySelectorAll('.hero__focus-panel-color').forEach((c) => {
        c.classList.remove('selected');
        c.setAttribute('aria-pressed', 'false');
      });
      target.classList.add('selected');
      target.setAttribute('aria-pressed', 'true');
    });
  }

  return el;
}

export function createPanelBtn(product, panel) {
  const el = document.createElement('button');
  el.className = 'hero__focus-panel-btn';
  el.type = 'button';

  if (!product.inStock) {
    el.classList.add('is-sold-out');
    el.disabled = true;
    el.setAttribute('aria-disabled', 'true');
    el.innerHTML = '<span>Sold out</span><span>' + formatPrice(product.price) + '</span>';
    return el;
  }

  el.innerHTML = '<span aria-live="polite">Add to Cart</span><span>' + formatPrice(product.price) + '</span>';
  el.setAttribute('data-haptic-own', '');
  const label = el.firstElementChild;
  let revert = null;

  el.addEventListener('click', () => {
    const sizeEl = panel.querySelector('.hero__focus-panel-size.selected');
    const colorEl = panel.querySelector('.hero__focus-panel-color.selected');
    addToCart(
      product.id,
      sizeEl ? sizeEl.textContent : '',
      colorEl ? colorEl.getAttribute('aria-label') : '',
    );
    haptic('success');
    label.textContent = 'Added to cart';
    el.classList.add('is-added');
    if (revert) revert.kill();
    revert = gsap.delayedCall(ADDED_HOLD, () => {
      label.textContent = 'Add to Cart';
      el.classList.remove('is-added');
    });
  });
  return el;
}

export function createPanelGroup(product) {
  const panel = createPanel(product);
  const btn = createPanelBtn(product, panel);

  if (isMobile()) {
    panel.classList.add('hero__focus-panel-wrapper--mobile');
    btn.classList.add('hero__focus-panel-btn--mobile');
    return { wrapper: panel, panel, btn };
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'hero__focus-panel-wrapper';
  wrapper.setAttribute('data-lenis-prevent', '');
  btn.classList.add('hero__focus-panel-btn--desktop');
  wrapper.appendChild(panel);
  wrapper.appendChild(btn);

  return { wrapper, panel, btn };
}