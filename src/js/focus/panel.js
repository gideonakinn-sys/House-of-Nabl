import gsap from 'gsap';
import { isMobile, formatPrice, prefersReducedMotion } from '../utils/dom.js';
import { getImageSrc, getOutfitUrl } from '../utils/data.js';
import { addToCart } from '../cart.js';
import { openMeasure } from '../measure/index.js';

const ADDED_HOLD = 5;
const COPIED_HOLD = 3;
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
  const otherButton = el.querySelector('.hero__focus-panel-color-other');
  const shown = product.colors.map((c) => c.name);
  let lastSwatch = options.querySelector('.selected');

  options.addEventListener('click', (e) => {
    const clicked = e.target.closest('button');
    if (!clicked) return;
    const isClosing = clicked === otherButton && !other.hidden;
    const target = isClosing ? lastSwatch : clicked;
    options.querySelectorAll('button').forEach((button) => {
      button.classList.toggle('selected', button === target);
      button.setAttribute('aria-pressed', String(button === target));
    });
    const isOther = target === otherButton;
    if (!isOther) lastSwatch = target;
    const colour = target.getAttribute('aria-label');
    other.hidden = !isOther;
    otherButton.setAttribute('aria-expanded', String(isOther));
    name.textContent = isOther ? 'Your own' : colour + (shown.includes(colour) ? '' : ' (photos show ' + shown[0] + ')');
    if (isOther) input.focus();
  });
}

function createRow(id, label, content) {
  return [
    '<div class="hero__focus-panel-row">',
      '<button type="button" class="hero__focus-panel-toggle" aria-expanded="false" aria-controls="' + id + '">' + label,
        '<svg class="hero__focus-panel-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5l5 5 5-5" /></svg>',
      '</button>',
      '<div class="hero__focus-panel-value" id="' + id + '" hidden>' + content + '</div>',
    '</div>',
  ].join('');
}

function setRow(toggle, isOpen) {
  const content = toggle.nextElementSibling;
  if (content.hidden !== isOpen) return;
  const duration = prefersReducedMotion() ? 0 : 0.3;
  content.hidden = !isOpen;
  toggle.setAttribute('aria-expanded', String(isOpen));
  gsap.to(toggle.querySelector('.hero__focus-panel-chevron'), { rotation: isOpen ? 180 : 0, duration, ease: 'power2.out', overwrite: 'auto' });
  if (!isOpen) return;
  gsap.fromTo(content, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration, ease: 'power2.out', overwrite: 'auto' });
}

function initRows(el) {
  const toggles = el.querySelectorAll('.hero__focus-panel-toggle');
  el.querySelector('.hero__focus-panel-meta').addEventListener('click', (e) => {
    const clicked = e.target.closest('.hero__focus-panel-toggle');
    if (!clicked) return;
    const isOpening = clicked.getAttribute('aria-expanded') === 'false';
    toggles.forEach((toggle) => setRow(toggle, toggle === clicked && isOpening));
    if (isOpening) clicked.parentElement.scrollIntoView({ block: 'nearest' });
  });
}

function initDescription(el) {
  const desc = el.querySelector('.hero__focus-panel-desc');
  const text = desc.querySelector('p');
  const more = desc.querySelector('.hero__focus-panel-more');

  more.addEventListener('click', () => {
    const isShort = desc.classList.toggle('is-short');
    more.setAttribute('aria-expanded', String(!isShort));
    more.textContent = isShort ? 'more' : 'less';
    if (isShort) return;
    gsap.fromTo(text, { opacity: 0.4 }, { opacity: 1, duration: prefersReducedMotion() ? 0 : 0.3, ease: 'power2.out', overwrite: 'auto' });
  });

  new ResizeObserver(() => {
    if (desc.classList.contains('is-short')) more.hidden = text.scrollHeight <= text.clientHeight + 1;
  }).observe(desc);
}

function copyBySelection(text, button) {
  const field = document.createElement('textarea');
  field.value = text;
  field.className = 'hero__focus-panel-copy';
  button.after(field);
  field.select();
  const isCopied = document.execCommand('copy');
  field.remove();
  button.focus();
  return isCopied;
}

function copyLink(text, button) {
  if (!navigator.clipboard) return Promise.resolve(copyBySelection(text, button));
  return navigator.clipboard.writeText(text).then(() => true, () => copyBySelection(text, button));
}

function initShare(el, product) {
  const button = el.querySelector('.hero__focus-panel-share');
  const url = new URL(getOutfitUrl(product.id), window.location.href).href;
  const canShare = isMobile() && Boolean(navigator.share);
  let revert = null;

  button.addEventListener('click', () => {
    if (canShare) {
      navigator.share({ title: product.name + ' \u2014 Nabl', url }).catch(() => {});
      return;
    }
    copyLink(url, button).then((isCopied) => {
      button.textContent = isCopied ? 'Copied' : 'Copy failed';
      if (revert) revert.kill();
      revert = gsap.delayedCall(COPIED_HOLD, () => {
        button.textContent = 'Share';
      });
    });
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
    product.price ? '<p class="hero__focus-panel-price">' + formatPrice(product.price) + '</p>' : '',
    '<div class="hero__focus-panel-desc is-short">',
      '<p id="focus-panel-desc">' + product.description + '</p>',
      '<button type="button" class="hero__focus-panel-more" aria-expanded="false" aria-controls="focus-panel-desc">more</button>',
    '</div>',
    '<div class="hero__focus-panel-colors">',
      '<span class="hero__focus-panel-size-label">Colour: <span class="hero__focus-panel-color-name" aria-live="polite">' + product.colors[0].name + '</span></span>',
      '<div class="hero__focus-panel-color-options">' + colorsHTML,
        '<button type="button" class="hero__focus-panel-color-other" data-other aria-pressed="false" aria-expanded="false">Another colour</button>',
      '</div>',
      '<div class="hero__focus-panel-other" hidden>',
        '<input class="hero__focus-panel-other-input" type="text" maxlength="40" autocomplete="off" placeholder="e.g. Emerald green" aria-label="The colour you want" />',
        '<p class="hero__focus-panel-other-hint">Type the colour you want, then add your measurements.</p>',
      '</div>',
    '</div>',
    '<div class="hero__focus-panel-meta">',
      createRow('focus-panel-order', 'How to order', '<ol class="hero__focus-panel-steps"><li>Choose a colour.</li><li>Add your measurements.</li><li>Send your order on WhatsApp.</li></ol>'),
      createRow('focus-panel-delivery', 'Delivery', '<p>We confirm the delivery date with you on WhatsApp.</p>'),
    '</div>',
    '<p class="hero__focus-panel-summary">Made to measure. Order on WhatsApp. <button type="button" class="hero__focus-panel-share" aria-live="polite">Share</button></p>',
  ].join('');

  initColours(el, product);
  initRows(el);
  initDescription(el);
  initShare(el, product);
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
    el.innerHTML = '<span>Sold out</span>';
    return el;
  }

  el.innerHTML = '<span aria-live="polite">' + BUTTON_LABEL + '</span>';
  const label = el.firstElementChild;
  let revert = null;

  function onMeasured(measurements) {
    addToCart(product.id, readColour(panel), measurements, {
      src: getImageSrc(product.imageKey),
      colour: panel.querySelector('.hero__focus-panel-color-options .selected').style.backgroundColor,
    });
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