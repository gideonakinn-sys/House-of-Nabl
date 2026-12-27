import gsap from 'gsap';
import { escapeHtml, isMobile, prefersReducedMotion } from '../utils/dom.js';
import { haptic } from '../utils/haptics.js';
import { fetchSizeGuide } from '../utils/data.js';
import { createStage } from './stage.js';
import { formatValue, getMeasures, isInRange, loadMeasurements, saveMeasurements, toCm } from './measures.js';

const CONFIG = {
  durationOpen: 0.45,
  durationClose: 0.3,
  easeOpen: 'power3.out',
  easeClose: 'power2.inOut',
  offsetY: 24,
  errorDelay: 1,
  units: [
    { id: 'cm', label: 'cm', name: 'Centimetres' },
    { id: 'in', label: 'in', name: 'Inches' },
  ],
};

let session = null;

function getField(id) {
  return session.root.querySelector('.measure__field[data-id="' + id + '"]');
}

function getInput(id) {
  return getField(id).querySelector('.measure__input');
}

function getMeasure(id) {
  return session.measures.find((measure) => measure.id === id);
}

function hasValue(id) {
  return typeof session.values[id] === 'number';
}

function getMissing() {
  return session.measures.filter((measure) => !hasValue(measure.id));
}

function getNextId() {
  const { measures, activeId } = session;
  const index = measures.findIndex((measure) => measure.id === activeId);
  const ordered = measures.slice(index + 1).concat(measures.slice(0, index));
  const next = ordered.find((measure) => !hasValue(measure.id));
  return next ? next.id : null;
}

function createField(measure) {
  const id = 'measure-' + measure.id;
  return [
    '<li class="measure__field" data-id="' + measure.id + '">',
      '<div class="measure__field-row">',
        '<label class="measure__label" for="' + id + '">' + measure.label + '</label>',
        '<input class="measure__input" id="' + id + '" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" placeholder="0" aria-describedby="' + id + '-how ' + id + '-error" />',
        '<span class="measure__unit"></span>',
      '</div>',
      '<p class="measure__how" id="' + id + '-how">' + measure.text + '</p>',
      '<p class="measure__error" id="' + id + '-error" role="alert"></p>',
    '</li>',
  ].join('');
}

function createShell(product) {
  const root = document.createElement('div');
  root.className = 'measure';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'measure-title');
  root.setAttribute('data-lenis-prevent', '');
  root.innerHTML = [
    '<div class="measure__stage bg-grid-dots"></div>',
    '<form class="measure__form" novalidate>',
      '<div class="measure__head">',
        '<div>',
          '<p class="measure__product">' + escapeHtml(product.name) + '</p>',
          '<h2 class="measure__title" id="measure-title">Your measurements</h2>',
        '</div>',
        '<button type="button" class="measure__close">Back</button>',
      '</div>',
      '<div class="measure__bar">',
        '<p class="measure__progress" aria-live="polite"></p>',
        '<div class="measure__units" role="group" aria-label="Unit">',
          CONFIG.units.map((unit) => '<button type="button" class="measure__unit-btn" data-unit="' + unit.id + '" aria-label="' + unit.name + '">' + unit.label + '</button>').join(''),
        '</div>',
      '</div>',
      '<p class="measure__intro"></p>',
      '<ul class="measure__fields">' + session.measures.map(createField).join('') + '</ul>',
      '<div class="measure__foot">',
        '<button type="button" class="measure__overview">See whole body</button>',
        '<button type="submit" class="measure__next"></button>',
      '</div>',
    '</form>',
  ].join('');
  return root;
}

function getNextLabel() {
  const missing = getMissing();
  if (session.activeId) {
    const nextId = getNextId();
    if (nextId) return 'Next: ' + getMeasure(nextId).label;
    return 'See all measurements';
  }
  if (!missing.length) return session.doneLabel;
  return missing.length === session.measures.length ? 'Start measuring' : 'Continue: ' + missing[0].label;
}

function getIntro(missing) {
  const { form } = session.guide;
  if (!missing.length) return form.review.replace('{button}', session.doneLabel);
  return isMobile() ? form.introTouch : form.intro;
}

function updateStatus() {
  const { root, measures, activeId } = session;
  const missing = getMissing();
  const next = root.querySelector('.measure__next');
  root.classList.toggle('is-focused', Boolean(activeId));
  root.querySelector('.measure__progress').textContent = (measures.length - missing.length) + ' of ' + measures.length + ' added';
  root.querySelector('.measure__intro').textContent = getIntro(missing);
  root.querySelector('.measure__overview').hidden = !activeId;
  next.textContent = getNextLabel();
  next.disabled = Boolean(activeId) && !hasValue(activeId);
  next.toggleAttribute('data-haptic-own', !activeId && !missing.length);
}

function updateTag(id) {
  const text = hasValue(id) ? formatValue(session.values[id], session.unit) + ' ' + session.unit : '';
  session.stage.setValue(id, text);
}

function renderUnit() {
  const { root, unit, measures } = session;
  root.querySelectorAll('.measure__unit-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.unit === unit));
  });
  root.querySelectorAll('.measure__unit').forEach((el) => {
    el.textContent = unit;
  });
  measures.forEach(({ id }) => {
    if (hasValue(id)) getInput(id).value = formatValue(session.values[id], unit);
    updateTag(id);
  });
}

function setError(id, text) {
  getField(id).querySelector('.measure__error').textContent = text;
  getInput(id).setAttribute('aria-invalid', String(Boolean(text)));
}

function persist() {
  const saved = loadMeasurements();
  saveMeasurements({ unit: session.unit, values: { ...saved.values, ...session.values } });
}

function readInput(id) {
  const raw = getInput(id).value.trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(raw)) return null;
  return toCm(Number(raw), session.unit);
}

function checkField(id) {
  const measure = getMeasure(id);
  const { unit } = session;
  const cm = readInput(id);
  if (cm === null) {
    setError(id, 'Enter your ' + measure.label.toLowerCase() + ' measurement as a number.');
    return false;
  }
  if (!isInRange(measure, cm)) {
    setError(id, 'Check this number and the unit. We expect ' + formatValue(measure.min, unit) + ' to ' + formatValue(measure.max, unit) + ' ' + unit + '.');
    return false;
  }
  setError(id, '');
  return true;
}

function onInput(e) {
  const field = e.target.closest('.measure__field');
  if (!field) return;
  const { id } = field.dataset;
  const cm = readInput(id);
  setError(id, '');
  if (cm !== null && isInRange(getMeasure(id), cm)) {
    session.values[id] = cm;
    session.stage.setShape(session.values);
    persist();
  } else {
    delete session.values[id];
  }
  const typed = e.target.value.trim();
  session.stage.setValue(id, typed ? typed + ' ' + session.unit : '');
  updateStatus();
  if (session.errorTimer) session.errorTimer.kill();
  if (typed && !hasValue(id)) session.errorTimer = gsap.delayedCall(CONFIG.errorDelay, () => checkField(id));
}

function activate(id) {
  if (!session || session.activeId === id) return;
  const previous = session.activeId;
  if (previous && getInput(previous).value.trim() && checkField(previous)) {
    getInput(previous).value = formatValue(session.values[previous], session.unit);
    updateTag(previous);
  }
  session.activeId = id;
  session.root.querySelectorAll('.measure__field').forEach((field) => {
    field.classList.toggle('is-active', field.dataset.id === id);
  });
  updateStatus();
  session.stage.focus(id);
  if (!id) return;

  const field = getField(id);
  const input = getInput(id);
  if (document.activeElement !== input) {
    input.focus({ preventScroll: true });
    input.select();
  }
  const list = field.parentElement;
  const offset = field.offsetTop - list.offsetTop;
  if (offset < list.scrollTop || offset + field.offsetHeight > list.scrollTop + list.clientHeight) {
    list.scrollTop = offset - list.clientHeight / 3;
  }
}

function showOverview() {
  activate(null);
  session.root.querySelector('.measure__next').focus({ preventScroll: true });
}

function finish() {
  const { onDone, unit, measures, values } = session;
  const picked = {};
  measures.forEach(({ id }) => {
    picked[id] = values[id];
  });
  haptic('success');
  closeMeasure();
  onDone({ unit, values: picked });
}

function onSubmit(e) {
  e.preventDefault();
  const { activeId } = session;
  if (activeId) {
    if (!checkField(activeId)) {
      getInput(activeId).focus({ preventScroll: true });
      return;
    }
    const nextId = getNextId();
    if (nextId) activate(nextId); else showOverview();
    return;
  }
  const missing = getMissing();
  if (missing.length) activate(missing[0].id); else finish();
}

function setUnit(unit) {
  if (session.unit === unit) return;
  session.unit = unit;
  session.measures.forEach(({ id }) => setError(id, ''));
  session.measures.forEach(({ id }) => {
    if (hasValue(id)) return;
    const cm = readInput(id);
    if (cm !== null && isInRange(getMeasure(id), cm)) session.values[id] = cm;
  });
  session.stage.setShape(session.values);
  renderUnit();
  updateStatus();
  persist();
}

function fitViewport() {
  const viewport = window.visualViewport;
  if (!session || !viewport) return;
  session.root.style.top = viewport.offsetTop + 'px';
  session.root.style.height = viewport.height + 'px';
}

function onKeydown(e) {
  if (!session) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (session.activeId) showOverview(); else closeMeasure();
    return;
  }
  if (e.key !== 'Tab') return;
  const focusables = Array.from(session.root.querySelectorAll('button, input')).filter((el) => el.offsetParent && getComputedStyle(el).visibility !== 'hidden');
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

export async function openMeasure({ product, measurements, doneLabel, trigger, onDone }) {
  if (session) return;
  const guide = await fetchSizeGuide();
  if (!guide || session) return;

  const start = measurements || loadMeasurements();
  session = { guide, doneLabel, trigger, onDone, unit: start.unit, values: { ...start.values }, measures: getMeasures(guide, product.sizeGuide), activeId: null };
  const root = createShell(product);
  session.root = root;
  document.body.appendChild(root);
  document.body.classList.add('measure-open');
  session.stage = createStage(root.querySelector('.measure__stage'), session.measures, activate);

  root.querySelector('.measure__form').addEventListener('submit', onSubmit);
  root.querySelector('.measure__close').addEventListener('click', closeMeasure);
  root.querySelector('.measure__overview').addEventListener('click', showOverview);
  root.querySelector('.measure__fields').addEventListener('input', onInput);
  root.querySelector('.measure__fields').addEventListener('focusin', (e) => activate(e.target.closest('.measure__field').dataset.id));
  root.querySelector('.measure__units').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-unit]');
    if (btn) setUnit(btn.dataset.unit);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitViewport);
    window.visualViewport.addEventListener('scroll', fitViewport);
  }

  fitViewport();
  renderUnit();
  updateStatus();
  session.stage.setShape(session.values, true);
  session.stage.focus(null, true);
  root.querySelector('.measure__next').focus({ preventScroll: true });

  if (prefersReducedMotion()) return;
  gsap.fromTo(root, { opacity: 0, y: CONFIG.offsetY }, { opacity: 1, y: 0, duration: CONFIG.durationOpen, ease: CONFIG.easeOpen, clearProps: 'transform,opacity' });
}

export function closeMeasure() {
  if (!session) return;
  const { root, stage, trigger, errorTimer } = session;
  if (errorTimer) errorTimer.kill();
  session = null;
  document.body.classList.remove('measure-open');
  if (window.visualViewport) {
    window.visualViewport.removeEventListener('resize', fitViewport);
    window.visualViewport.removeEventListener('scroll', fitViewport);
  }
  if (trigger && trigger.isConnected) trigger.focus();

  const remove = () => {
    stage.destroy();
    root.remove();
  };
  if (prefersReducedMotion()) {
    remove();
    return;
  }
  root.style.pointerEvents = 'none';
  gsap.to(root, { opacity: 0, y: CONFIG.offsetY, duration: CONFIG.durationClose, ease: CONFIG.easeClose, overwrite: true, onComplete: remove });
}

export function initMeasure() {
  window.addEventListener('keydown', onKeydown, true);
}
