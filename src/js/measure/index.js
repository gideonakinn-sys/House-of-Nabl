import gsap from 'gsap';
import { BACK_ICON, escapeHtml, prefersReducedMotion } from '../utils/dom.js';
import { haptic } from '../utils/haptics.js';
import { fetchSizeGuide } from '../utils/data.js';
import { closeLayer, openLayer } from '../layers.js';
import { createStage } from './stage.js';
import { formatValue, getMeasures, isInRange, loadMeasurements, saveMeasurements, toCm } from './measures.js';

const CONFIG = {
  durationOpen: 0.45,
  durationClose: 0.3,
  easeOpen: 'power3.out',
  easeClose: 'power2.inOut',
  offsetY: 24,
  errorDelay: 1,
  listedSkips: 3,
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

function getOpen() {
  return getMissing().filter((measure) => !session.skipped.has(measure.id));
}

function isTyped(id) {
  return Boolean(getInput(id).value.trim());
}

function getNextId() {
  const { measures, activeId } = session;
  const index = measures.findIndex((measure) => measure.id === activeId);
  const ordered = measures.slice(index + 1).concat(measures.slice(0, index));
  const next = ordered.find((measure) => !hasValue(measure.id) && !session.skipped.has(measure.id));
  return next ? next.id : null;
}

function createField(measure) {
  const id = 'measure-' + measure.id;
  return [
    '<li class="measure__field" data-id="' + measure.id + '">',
      '<div class="measure__field-row">',
        '<label class="measure__label" for="' + id + '">' + measure.label + '</label>',
        '<input class="measure__input" id="' + id + '" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" placeholder="\u2013" aria-describedby="' + id + '-how ' + id + '-error" />',
        '<span class="measure__unit"></span>',
      '</div>',
      '<p class="measure__how" id="' + id + '-how">' + measure.text + '</p>',
      '<p class="measure__error" id="' + id + '-error" role="alert"></p>',
      '<button type="button" class="measure__switch" hidden></button>',
    '</li>',
  ].join('');
}

function createTab(section) {
  return [
    '<button type="button" class="measure__tab" aria-pressed="false">',
      '<span class="measure__tab-label">' + section.label + '</span>',
      '<span class="measure__tab-status"></span>',
    '</button>',
  ].join('');
}

function createSection(section) {
  return '<li class="measure__section" hidden><ul class="measure__section-fields">' + section.measures.map(createField).join('') + '</ul></li>';
}

function getSections(guide, measures) {
  return guide.groups
    .map((group) => ({ label: group.label, measures: measures.filter((measure) => group.ids.includes(measure.id)) }))
    .filter((section) => section.measures.length);
}

function findSection(id) {
  return session.sections.findIndex((section) => section.measures.some((measure) => measure.id === id));
}

function openSection(index) {
  const tabs = session.root.querySelectorAll('.measure__tab');
  session.root.querySelectorAll('.measure__section').forEach((section, i) => {
    const isOpen = i === index;
    if (section.hidden !== isOpen) return;
    section.hidden = !isOpen;
    tabs[i].setAttribute('aria-pressed', String(isOpen));
    if (!isOpen) return;
    section.parentElement.scrollTop = 0;
    if (!prefersReducedMotion()) gsap.fromTo(section, { opacity: 0 }, { opacity: 1, duration: CONFIG.durationClose, ease: CONFIG.easeOpen, overwrite: 'auto' });
  });
}

function openNextSection() {
  const [next] = getOpen().concat(getMissing());
  openSection(next ? findSection(next.id) : 0);
}

function getSectionStatus({ measures }) {
  const added = measures.filter((measure) => hasValue(measure.id)).length;
  const skipped = measures.filter((measure) => session.skipped.has(measure.id)).length;
  if (added === measures.length) return { state: 'done', text: 'Done' };
  if (added + skipped === measures.length) return { state: 'skipped', text: skipped + ' skipped' };
  return { state: 'open', text: added + ' of ' + measures.length };
}

function updateSections() {
  session.root.querySelectorAll('.measure__tab').forEach((tab, i) => {
    const { state, text } = getSectionStatus(session.sections[i]);
    tab.dataset.state = state;
    tab.querySelector('.measure__tab-status').textContent = text;
  });
}

function onTabClick(tab) {
  const index = Array.from(session.root.querySelectorAll('.measure__tab')).indexOf(tab);
  activate(null);
  openSection(index);
}

function getHelpLink(product) {
  const text = 'Hello House of Nabl, I need help measuring for: ' + product.name + '.';
  return 'https://wa.me/' + session.guide.whatsapp + '?text=' + encodeURIComponent(text);
}

function createShell(product) {
  const root = document.createElement('div');
  root.className = 'measure';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'measure-title');
  root.setAttribute('data-lenis-prevent', '');
  root.innerHTML = [
    '<button type="button" class="back-btn measure__close" aria-label="Back">' + BACK_ICON + '</button>',
    '<div class="measure__stage"></div>',
    '<form class="measure__form" novalidate>',
      '<div class="measure__head">',
        '<div>',
          '<p class="measure__product">' + escapeHtml(product.name) + '</p>',
          '<h2 class="measure__title" id="measure-title">Your measurements</h2>',
        '</div>',
        '<a class="measure__help" href="' + getHelpLink(product) + '" target="_blank" rel="noopener noreferrer" aria-label="Get help on WhatsApp">Get help</a>',
      '</div>',
      '<div class="measure__bar">',
        '<p class="measure__progress" aria-live="polite"></p>',
        '<div class="measure__units" role="group" aria-label="Unit">',
          CONFIG.units.map((unit) => '<button type="button" class="measure__unit-btn" data-unit="' + unit.id + '" aria-label="' + unit.name + '">' + unit.label + '</button>').join(''),
        '</div>',
      '</div>',
      '<div class="measure__track" aria-hidden="true"><span class="measure__fill"></span></div>',
      '<p class="measure__intro"><span class="measure__intro-text"></span> <button type="button" class="measure__fresh">Start fresh</button><button type="button" class="measure__add"></button><span class="measure__intro-tail"></span></p>',
      '<div class="measure__tabs" role="group" aria-label="Body section">' + session.sections.map(createTab).join('') + '</div>',
      '<ul class="measure__fields">' + session.sections.map(createSection).join('') + '</ul>',
      '<div class="measure__foot">',
        '<button type="button" class="measure__overview">See whole body</button>',
        '<button type="submit" class="measure__next"></button>',
      '</div>',
    '</form>',
  ].join('');
  return root;
}

function getNextLabel() {
  const open = getOpen();
  const { activeId, measures, doneLabel } = session;
  if (activeId) {
    if (!isTyped(activeId)) return 'Skip for now';
    const nextId = getNextId();
    return nextId ? 'Next: ' + getMeasure(nextId).label : 'Review measurements';
  }
  if (!open.length) return doneLabel;
  return open.length === measures.length ? 'Start measuring' : 'Continue: ' + open[0].label;
}

function getIntro() {
  const { form } = session.guide;
  const missing = getMissing();
  if (session.isSaved) return form.saved;
  if (getOpen().length) return form.intro;
  if (!missing.length) return form.review;
  const names = missing.map((measure) => measure.label.toLowerCase());
  return form.skipped.replace('{parts}', names.length > CONFIG.listedSkips ? names.length + ' measurements' : names.join(', '));
}

function updateStatus() {
  const { root, measures, activeId } = session;
  const missing = getMissing();
  const next = root.querySelector('.measure__next');
  root.classList.toggle('is-focused', Boolean(activeId));
  root.querySelector('.measure__progress').textContent = (measures.length - missing.length) + ' of ' + measures.length + ' added';
  root.querySelector('.measure__intro-text').textContent = getIntro();
  root.querySelector('.measure__fresh').hidden = !session.isSaved;
  const isShort = !session.isSaved && missing.length > 0 && !getOpen().length;
  root.querySelector('.measure__intro').classList.toggle('is-skipped', isShort);
  root.querySelector('.measure__add').hidden = !isShort;
  root.querySelector('.measure__add').textContent = missing.length > 1 ? 'Add them now' : 'Add it now';
  root.querySelector('.measure__intro-tail').textContent = isShort ? session.guide.form.skippedTail : '';
  root.querySelector('.measure__overview').hidden = !activeId;
  const isSkip = Boolean(activeId) && !isTyped(activeId);
  next.textContent = getNextLabel();
  next.disabled = Boolean(activeId) && !isSkip && !hasValue(activeId);
  next.classList.toggle('is-skip', isSkip);
  next.toggleAttribute('data-haptic-own', !activeId && !getOpen().length);
  measures.forEach(({ id }) => {
    const isSkipped = session.skipped.has(id);
    getField(id).classList.toggle('is-skipped', isSkipped);
    getInput(id).placeholder = isSkipped ? 'Skipped' : '\u2013';
    session.stage.setSkipped(id, isSkipped);
  });
  updateSections();
  gsap.to(root.querySelector('.measure__fill'), {
    scaleX: (measures.length - missing.length) / measures.length,
    duration: prefersReducedMotion() ? 0 : CONFIG.durationOpen,
    ease: CONFIG.easeOpen,
    overwrite: 'auto',
  });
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

function getOtherUnit() {
  return session.unit === 'cm' ? 'in' : 'cm';
}

function setError(id, text, isOtherUnit) {
  const button = getField(id).querySelector('.measure__switch');
  button.hidden = !isOtherUnit;
  if (isOtherUnit) button.textContent = 'Yes, use ' + CONFIG.units.find((unit) => unit.id === getOtherUnit()).name.toLowerCase();
  getField(id).querySelector('.measure__error').textContent = text;
  getInput(id).setAttribute('aria-invalid', String(Boolean(text)));
}

function persist() {
  const saved = loadMeasurements();
  saveMeasurements({ unit: session.unit, values: { ...saved.values, ...session.values } });
}

function readInput(id, unit = session.unit) {
  const raw = getInput(id).value.trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(raw)) return null;
  return toCm(Number(raw), unit);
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
    const typed = getInput(id).value.trim();
    if (isInRange(measure, readInput(id, getOtherUnit()))) {
      setError(id, 'Did you mean ' + typed + ' ' + (getOtherUnit() === 'in' ? 'inches' : 'cm') + '?', true);
      return false;
    }
    setError(id, 'Check this number. It is usually ' + formatValue(measure.min, unit) + ' to ' + formatValue(measure.max, unit) + ' ' + unit + '.');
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
  session.isSaved = false;
  if (typed) session.skipped.delete(id);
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
  const list = session.root.querySelector('.measure__fields');
  if (!id) {
    list.scrollTop = 0;
    return;
  }

  openSection(findSection(id));
  const field = getField(id);
  const input = getInput(id);
  if (document.activeElement !== input) {
    input.focus({ preventScroll: true });
    input.select();
  }
  const top = field.offsetTop;
  if (top < list.scrollTop || top + field.offsetHeight > list.scrollTop + list.clientHeight) {
    list.scrollTop = top - list.clientHeight / 3;
  }
}

function showOverview() {
  activate(null);
  openNextSection();
  session.root.querySelector('.measure__next').focus({ preventScroll: true });
}

function finish() {
  const { onDone, unit, measures, values } = session;
  const picked = {};
  measures.forEach(({ id }) => {
    if (hasValue(id)) picked[id] = values[id];
  });
  haptic('success');
  closeMeasure();
  onDone({ unit, values: picked });
}

function onSubmit(e) {
  e.preventDefault();
  const { activeId } = session;
  if (activeId) {
    if (!isTyped(activeId)) {
      session.skipped.add(activeId);
      setError(activeId, '');
    } else if (!checkField(activeId)) {
      getInput(activeId).focus({ preventScroll: true });
      return;
    }
    const nextId = getNextId();
    if (nextId) activate(nextId); else showOverview();
    return;
  }
  const open = getOpen();
  if (open.length) activate(open[0].id); else finish();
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

function switchUnit(id) {
  setUnit(getOtherUnit());
  getInput(id).focus({ preventScroll: true });
}

function addSkipped() {
  const [first] = getMissing();
  session.skipped.clear();
  activate(first.id);
}

function startFresh() {
  session.values = {};
  session.skipped.clear();
  session.isSaved = false;
  session.measures.forEach(({ id }) => {
    getInput(id).value = '';
    setError(id, '');
    updateTag(id);
  });
  saveMeasurements({ unit: session.unit, values: {} });
  session.stage.setShape(session.values);
  updateStatus();
  openNextSection();
  session.root.querySelector('.measure__next').focus({ preventScroll: true });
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
  const focusables = Array.from(session.root.querySelectorAll('button, input, a[href]')).filter((el) => el.offsetParent && getComputedStyle(el).visibility !== 'hidden');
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
  session = { guide, doneLabel, trigger, onDone, unit: start.unit, values: { ...start.values }, measures: getMeasures(guide, product), activeId: null, skipped: new Set(), isSaved: false };
  if (measurements) getMissing().forEach((measure) => session.skipped.add(measure.id));
  session.sections = getSections(guide, session.measures);
  session.isSaved = !measurements && session.measures.some((measure) => hasValue(measure.id));
  const root = createShell(product);
  session.root = root;
  document.body.appendChild(root);
  document.body.classList.add('measure-open');
  openLayer(closeMeasure);
  session.stage = createStage(root.querySelector('.measure__stage'), session.measures, activate);

  root.querySelector('.measure__form').addEventListener('submit', onSubmit);
  root.querySelector('.measure__close').addEventListener('click', closeMeasure);
  root.querySelector('.measure__overview').addEventListener('click', showOverview);
  root.querySelector('.measure__fresh').addEventListener('click', startFresh);
  root.querySelector('.measure__add').addEventListener('click', addSkipped);
  root.querySelector('.measure__tabs').addEventListener('click', (e) => {
    const tab = e.target.closest('.measure__tab');
    if (tab) onTabClick(tab);
  });
  root.querySelector('.measure__fields').addEventListener('input', onInput);
  root.querySelector('.measure__fields').addEventListener('click', (e) => {
    const button = e.target.closest('.measure__switch');
    if (button) switchUnit(button.closest('.measure__field').dataset.id);
  });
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
  openNextSection();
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
  closeLayer(closeMeasure);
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
