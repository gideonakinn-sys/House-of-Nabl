import gsap from 'gsap';
import { isMobile, formatPrice } from '../utils/dom.js';
import { addToCart } from '../cart.js';
import { openMeasure } from '../measure/index.js';

const ADDED_HOLD = 5;
const MAX_COLOURS = 5;
const BUTTON_LABEL = 'Add your measurements';

function getColours(product, palette) {
  const own = product.colors;
  return own.concat(palette.filter((c) => !own.some((o) => o.name === c.name))).slice(0, MAX_COLOURS);
}

function initColours(el, product) {
  const options = el.querySelector('.hero__focus-panel-color-options');
  const name = el.querySelector('.hero__focus-panel-color-name');
  const other = el.querySelector('.hero__focus-panel-other');
  const input = el.querySelector('.hero__focus-panel-other-input');
  const shown = product.colors.map((c) => c.name);

  options.addEventListener('click', (e) => {
    const target = e.target.closest('button');
    if (!target) return;
    options.querySelectorAll('button').forEach((button) => {
      button.classList.toggle('selected', button === target);
      button.setAttribute('aria-pressed', String(button === target));
    });
    const isOther = target.hasAttribute('data-other');
    const colour = target.getAttribute('aria-label');
    other.hidden = !isOther;
    name.textContent = isOther ? 'Your own' : colour + (shown.includes(colour) ? '' : ' (photos show ' + shown[0] + ')');
    if (isOther) input.focus();
  });
}

function readColour(panel) {
  const selected = panel.querySelector('.hero__focus-panel-color-options .selected');
  if (!selected.hasAttribute('data-other')) return selected.getAttribute('aria-label');
  return panel.querySelector('.hero__focus-panel-other-input').value.replace(/\s+/g, ' ').trim();
}

export function createPanel(product, palette) {
  const el = document.createElement('div');
  el.className = 'hero__focus-panel';

  const colorsHTML = getColours(product, palette).map((c, i) => {
    return '<button type="button" class="hero__focus-panel-color' + (i === 0 ? ' selected' : '') + '" style="background-color:' + c.hex + '" aria-pressed="' + (i === 0) + '" aria-label="' + c.name + '"></button>';
  }).join('');

  el.innerHTML = [
    product.collection ? '<p class="hero__focus-panel-collection">' + product.collection + '</p>' : '',
    '<h2 class="hero__focus-panel-title" id="focus-panel-title">' + product.name + '</h2>',
    '<p class="hero__focus-panel-desc">' + product.description + '</p>',
    '<div class="hero__focus-panel-colors">',
      '<span class="hero__focus-panel-size-label">Colour: <span class="hero__focus-panel-color-name" aria-live="polite">' + product.colors[0].name + '</span></span>',
      '<div class="hero__focus-panel-color-options">' + colorsHTML,
        '<button type="button" class="hero__focus-panel-color-other" data-other aria-pressed="false">Another colour</button>',
      '</div>',
      '<div class="hero__focus-panel-other" hidden>',
        '<input class="hero__focus-panel-other-input" type="text" maxlength="40" autocomplete="off" placeholder="e.g. Emerald green" aria-label="The colour you want" />',
        '<p class="hero__focus-panel-other-hint">Type the colour you want, then add your measurements.</p>',
      '</div>',
    '</div>',
    '<div class="hero__focus-panel-meta">',
      '<div class="hero__focus-panel-row"><span class="hero__focus-panel-label">How to order</span>',
        '<ol class="hero__focus-panel-value hero__focus-panel-steps"><li>Choose a colour.</li><li>Add your measurements.</li><li>Send your order on WhatsApp.</li></ol>',
      '</div>',
      '<div class="hero__focus-panel-row"><span class="hero__focus-panel-label">Delivery</span><span class="hero__focus-panel-value">We confirm the delivery date with you on WhatsApp.</span></div>',
    '</div>',
  ].join('');

  initColours(el, product);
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

  el.innerHTML = '<span aria-live="polite">' + BUTTON_LABEL + '</span><span>' + formatPrice(product.price) + '</span>';
  const label = el.firstElementChild;
  let revert = null;

  function onMeasured(measurements) {
    addToCart(product.id, readColour(panel), measurements);
    label.textContent = 'Added to cart';
    el.classList.add('is-added');
    if (revert) revert.kill();
    revert = gsap.delayedCall(ADDED_HOLD, () => {
      label.textContent = BUTTON_LABEL;
      el.classList.remove('is-added');
    });
  }

  const syncDisabled = () => {
    el.disabled = !readColour(panel);
  };
  panel.addEventListener('click', syncDisabled);
  panel.addEventListener('input', syncDisabled);

  el.addEventListener('click', () => {
    openMeasure({ product, trigger: el, doneLabel: 'Add to cart', onDone: onMeasured });
  });
  return el;
}

export function createPanelGroup(product, palette) {
  const panel = createPanel(product, palette);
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