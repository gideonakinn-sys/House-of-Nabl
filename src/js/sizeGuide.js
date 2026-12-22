import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';
import { fetchSizeGuide } from './utils/data.js';
import { createSizeFigure, setSizeFigureView } from './sizeFigure.js';

const CONFIG = {
  durationOpen: 0.45,
  durationClose: 0.3,
  easeOpen: 'power3.out',
  easeClose: 'power2.inOut',
  offsetY: 24,
  cmPerInch: 2.54,
};

const UNITS = [
  { id: 'cm', label: 'cm' },
  { id: 'in', label: 'in' },
];

let root = null;
let backdrop = null;
let sheet = null;
let guide = null;
let isOpen = false;
let returnFocusEl = null;
let didPadBody = false;
let activeCategory = null;
let activeUnit = 'cm';

function formatValue(cm) {
  if (typeof cm === 'string') return cm;
  if (activeUnit === 'cm') return String(cm);
  return String(Math.round((cm / CONFIG.cmPerInch) * 4) / 4);
}

function formatMeasure(value) {
  if (value && value.max) return 'Up to ' + formatValue(value.max);
  if (value && value.min) return formatValue(value.min) + '+';
  if (!Array.isArray(value)) return formatValue(value);
  return formatValue(value[0]) + '–' + formatValue(value[1]);
}

function getCategory(id) {
  if (!guide) return null;
  return guide.categories.find((c) => c.id === id) || guide.categories[0];
}

function renderChips(items, activeId, role) {
  return items.map((item) => {
    const isActive = item.id === activeId;
    return '<button type="button" class="size-guide__chip' + (isActive ? ' selected' : '') + '" data-' + role + '="' + item.id + '" aria-pressed="' + isActive + '">' + item.label + '</button>';
  }).join('');
}

function renderTable(category) {
  if (!category.rows || !category.rows.length) return '';

  const unitLabel = activeUnit === 'cm' ? 'centimetres' : 'inches';
  const head = '<tr><th scope="col">Size</th>' + category.columns.map((col) => {
    return '<th scope="col">' + col.label + '</th>';
  }).join('') + '</tr>';

  const body = category.rows.map((row) => {
    return '<tr><th scope="row">' + row.size + '</th>' + category.columns.map((col) => {
      return '<td>' + formatMeasure(row[col.key]) + '</td>';
    }).join('') + '</tr>';
  }).join('');

  return [
    '<div class="size-guide__table-wrap" role="region" aria-label="' + category.label + ' size chart" tabindex="0">',
      '<table class="size-guide__table">',
        '<caption class="size-guide__caption">' + category.label + ' size chart in ' + unitLabel + '</caption>',
        '<thead>' + head + '</thead>',
        '<tbody>' + body + '</tbody>',
      '</table>',
    '</div>',
  ].join('');
}

function renderNotes(category) {
  if (!category.notes || !category.notes.length) return '';

  return category.notes.map((note) => {
    return '<div class="size-guide__section"><span class="size-guide__label">' + note.label + '</span><p class="size-guide__value">' + note.text + '</p></div>';
  }).join('');
}

function renderMeasure(category) {
  if (!category.measure || !category.measure.length) return '';

  const items = category.measure.map((key) => {
    const step = guide.howToMeasure[key];
    if (!step) return '';
    return '<li class="size-guide__measure-item"><span class="size-guide__label">' + step.label + '</span><span class="size-guide__value">' + step.text + '</span></li>';
  }).join('');

  return [
    '<div class="size-guide__section">',
      '<h3 class="size-guide__heading">How to measure</h3>',
      '<ol class="size-guide__measure">' + items + '</ol>',
    '</div>',
  ].join('');
}

function renderContent() {
  const category = getCategory(activeCategory);
  if (!category) return;

  const showUnits = category.rows && category.rows.length > 0;
  const unitsEl = sheet.querySelector('.size-guide__group--units');
  unitsEl.hidden = !showUnits;

  sheet.querySelector('[data-options="category"]').innerHTML = renderChips(guide.categories, category.id, 'category');
  sheet.querySelector('[data-options="unit"]').innerHTML = renderChips(UNITS, activeUnit, 'unit');

  setSizeFigureView(category.figure || 'front');

  sheet.querySelector('.size-guide__content').innerHTML = [
    '<div class="size-guide__section">',
      '<span class="size-guide__label">Fit</span>',
      '<p class="size-guide__value">' + category.fit + '</p>',
    '</div>',
    renderTable(category),
    renderNotes(category),
    renderMeasure(category),
  ].join('');
}

function buildShell() {
  root = document.createElement('div');
  root.className = 'size-guide';
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('data-lenis-prevent', '');

  root.innerHTML = [
    '<div class="size-guide__backdrop"></div>',
    '<div class="size-guide__sheet" role="dialog" aria-modal="true" aria-labelledby="size-guide-title">',
      '<div class="size-guide__head">',
        '<div>',
          '<p class="size-guide__eyebrow">Size Guide</p>',
          '<h2 class="size-guide__title" id="size-guide-title">Find your fit</h2>',
        '</div>',
        '<button type="button" class="size-guide__close">Close</button>',
      '</div>',
      '<p class="size-guide__intro">' + guide.intro + '</p>',
      '<div class="size-guide__controls">',
        '<div class="size-guide__group">',
          '<span class="size-guide__label">Category</span>',
          '<div class="size-guide__options" data-options="category"></div>',
        '</div>',
        '<div class="size-guide__group size-guide__group--units">',
          '<span class="size-guide__label">Units</span>',
          '<div class="size-guide__options" data-options="unit"></div>',
        '</div>',
      '</div>',
      '<div class="size-guide__content"></div>',
      '<div class="size-guide__section size-guide__help">',
        '<span class="size-guide__label">Between sizes?</span>',
        '<p class="size-guide__value">' + guide.help + ' <a href="tel:' + guide.phone + '">' + guide.phoneLabel + '</a></p>',
      '</div>',
    '</div>',
  ].join('');

  document.body.appendChild(root);

  backdrop = root.querySelector('.size-guide__backdrop');
  sheet = root.querySelector('.size-guide__sheet');
  sheet.querySelector('.size-guide__content').before(createSizeFigure());

  gsap.set(backdrop, { opacity: 0 });
  gsap.set(sheet, { opacity: 0, y: CONFIG.offsetY });
  root.style.visibility = 'hidden';

  backdrop.addEventListener('click', closeSizeGuide);
  root.querySelector('.size-guide__close').addEventListener('click', closeSizeGuide);

  sheet.addEventListener('click', (e) => {
    const categoryBtn = e.target.closest('[data-category]');
    if (categoryBtn) {
      activeCategory = categoryBtn.dataset.category;
      renderContent();
      sheet.querySelector('[data-category="' + activeCategory + '"]').focus();
      return;
    }
    const unitBtn = e.target.closest('[data-unit]');
    if (unitBtn) {
      activeUnit = unitBtn.dataset.unit;
      renderContent();
      sheet.querySelector('[data-unit="' + activeUnit + '"]').focus();
    }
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
    closeSizeGuide();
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
  activeCategory = categoryId || activeCategory || guide.categories[0].id;
  renderContent();
  isOpen = true;

  root.setAttribute('aria-hidden', 'false');
  root.style.visibility = 'visible';
  sheet.scrollTop = 0;
  lockPage();

  root.querySelector('.size-guide__close').focus();

  if (prefersReducedMotion()) {
    gsap.set(backdrop, { opacity: 1 });
    gsap.set(sheet, { opacity: 1, y: 0 });
    return;
  }

  gsap.to(backdrop, { opacity: 1, duration: CONFIG.durationOpen, ease: CONFIG.easeOpen, overwrite: 'auto' });
  gsap.to(sheet, {
    opacity: 1,
    y: 0,
    duration: CONFIG.durationOpen,
    ease: CONFIG.easeOpen,
    delay: isMobile() ? 0 : 0.05,
    overwrite: 'auto',
  });
}

export function closeSizeGuide() {
  if (!isOpen) return;
  isOpen = false;

  root.setAttribute('aria-hidden', 'true');
  unlockPage();
  if (returnFocusEl) returnFocusEl.focus();
  returnFocusEl = null;

  if (prefersReducedMotion()) {
    gsap.set(backdrop, { opacity: 0 });
    gsap.set(sheet, { opacity: 0, y: CONFIG.offsetY });
    root.style.visibility = 'hidden';
    return;
  }

  gsap.to(backdrop, { opacity: 0, duration: CONFIG.durationClose, ease: CONFIG.easeClose, overwrite: 'auto' });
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
