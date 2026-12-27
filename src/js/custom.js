import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';
import { fetchProducts, fetchSizeGuide, getImageSrc } from './utils/data.js';
import { openMeasure } from './measure/index.js';
import { buildMeasurementLines } from './measure/measures.js';

const CONFIG = {
  durationIn: 1,
  rise: 40,
  stagger: 0.08,
  ease: 'power3.out',
  visibleShare: 0.2,
};

let phone = '';
let custom = null;
let measurements = null;

function createType(type, index) {
  return [
    '<label class="custom__type">',
      '<input class="custom__radio" type="radio" name="type" value="' + type.name + '"' + (index === 0 ? ' checked' : '') + ' />',
      '<span class="custom__chip">' + type.name + '</span>',
    '</label>',
  ].join('');
}

function createForm() {
  return [
    '<form class="custom__form">',
      '<fieldset class="custom__field">',
        '<legend class="custom__label">What would you like made?</legend>',
        '<div class="custom__types">' + custom.types.map(createType).join('') + '</div>',
      '</fieldset>',
      '<div class="custom__field custom__own" hidden>',
        '<label class="custom__label" for="custom-style">Name the style</label>',
        '<input class="custom__input" id="custom-style" name="outfit" type="text" maxlength="60" autocomplete="off" placeholder="' + custom.stylePlaceholder + '" />',
      '</div>',
      '<div class="custom__field">',
        '<label class="custom__label" for="custom-idea">Describe it</label>',
        '<textarea class="custom__input custom__input--idea" id="custom-idea" name="idea" rows="3" placeholder="' + custom.placeholder + '" required></textarea>',
      '</div>',
      '<div class="custom__row">',
        '<div class="custom__field">',
          '<label class="custom__label" for="custom-name">Your name</label>',
          '<input class="custom__input" id="custom-name" name="name" type="text" autocomplete="name" required />',
        '</div>',
        '<div class="custom__field">',
          '<label class="custom__label" for="custom-date">Needed by (optional)</label>',
          '<input class="custom__input" id="custom-date" name="date" type="date" />',
        '</div>',
      '</div>',
      '<div class="custom__measured" hidden><span>Measurements added</span><button type="button" class="custom__guide" data-edit>Change</button></div>',
      '<button type="submit" class="custom__submit">' + custom.cta + '</button>',
      '<p class="custom__hint" aria-live="polite"></p>',
      '<p class="custom__note">' + custom.note + ' <button type="button" class="custom__guide" data-size-guide>Open the measurement guide</button></p>',
    '</form>',
  ].join('');
}

function formatDate(value) {
  return new Date(value + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

function getType(form) {
  return custom.types.find((type) => type.name === new FormData(form).get('type'));
}

function getOutfit(form) {
  const type = getType(form);
  return type.isOther ? form.elements.outfit.value.trim() : type.name;
}

function buildMessage(form, guide) {
  const fields = new FormData(form);
  const date = fields.get('date');
  const lines = [
    'Hello House of Nabl, I would like to request a custom outfit.',
    '',
    'Name: ' + fields.get('name').trim(),
    'Outfit: ' + getOutfit(form) + (getType(form).isOther ? ' (my own style)' : ''),
    'Details: ' + fields.get('idea').trim(),
  ];
  if (date) lines.push('Needed by: ' + formatDate(date));
  lines.push('', '*My measurements*', buildMeasurementLines(guide, getType(form).sizeGuide, measurements).join('\n'));
  return lines.join('\n');
}

function getMissing(form) {
  return Array.from(form.querySelectorAll('[required]'))
    .filter((field) => !field.value.trim())
    .map((field) => custom.missing[field.name]);
}

function joinWords(words) {
  if (words.length < 2) return words.join('');
  return words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1];
}

function syncSubmit(form) {
  const missing = getMissing(form);
  const isDateValid = form.elements.date.checkValidity();
  form.querySelector('.custom__submit').disabled = missing.length > 0 || !isDateValid;
  const hint = form.querySelector('.custom__hint');
  hint.hidden = !missing.length && isDateValid;
  hint.textContent = missing.length ? 'To continue, add ' + joinWords(missing) + '.' : 'Choose a date from today onwards.';
}

function syncStyle(form) {
  const { isOther } = getType(form);
  form.querySelector('.custom__own').hidden = !isOther;
  form.elements.outfit.required = Boolean(isOther);
  syncSubmit(form);
}

function measure(form, trigger) {
  openMeasure({
    product: { name: getOutfit(form) || custom.title, sizeGuide: getType(form).sizeGuide },
    measurements,
    trigger,
    doneLabel: 'Save measurements',
    onDone: (result) => {
      measurements = result;
      form.querySelector('.custom__measured').hidden = false;
      form.querySelector('.custom__submit').textContent = custom.sendCta;
    },
  });
}

async function onSubmit(e) {
  e.preventDefault();
  const form = e.currentTarget;
  if (getMissing(form).length || !form.reportValidity()) return;
  if (!measurements) {
    measure(form, form.querySelector('.custom__submit'));
    return;
  }
  const guide = await fetchSizeGuide();
  window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(buildMessage(form, guide)), '_blank', 'noopener');
}

function initReveal(items, root) {
  if (prefersReducedMotion()) return;
  gsap.set(items, { opacity: 0, y: CONFIG.rise });

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    gsap.to(items, { opacity: 1, y: 0, duration: CONFIG.durationIn, ease: CONFIG.ease, stagger: CONFIG.stagger, clearProps: 'transform' });
  }, { threshold: CONFIG.visibleShare });
  observer.observe(root);
}

export async function initCustom() {
  const root = document.querySelector('.custom');
  if (!root) return;

  const data = await fetchProducts();
  if (!data || !data.custom) return;
  custom = data.custom;
  phone = data.phone.replace(/\D/g, '');

  root.innerHTML = [
    '<div class="custom__media">',
      '<img class="custom__photo" src="' + getImageSrc(data.custom.image) + '" alt="' + data.custom.alt + '" width="1365" height="2048" loading="lazy" decoding="async" />',
    '</div>',
    '<div class="custom__body">',
      '<h2 class="custom__title" id="custom-title">' + data.custom.title + '</h2>',
      '<p class="custom__lead">' + data.custom.lead + '</p>',
      createForm(),
    '</div>',
  ].join('');
  root.hidden = false;

  const now = new Date();
  root.querySelector('#custom-date').min = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  const form = root.querySelector('.custom__form');
  form.addEventListener('submit', onSubmit);
  form.addEventListener('input', () => syncSubmit(form));
  form.querySelector('.custom__types').addEventListener('change', () => syncStyle(form));
  form.querySelector('[data-edit]').addEventListener('click', (e) => measure(form, e.currentTarget));
  syncStyle(form);
  initReveal(root.querySelectorAll('.custom__title, .custom__lead, .custom__form'), root.querySelector('.custom__body'));
}
