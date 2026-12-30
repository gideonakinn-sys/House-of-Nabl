const CONFIG = {
  storageKey: 'nabl-measurements',
  cmPerInch: 2.54,
};

export function getMeasures(guide, outfit) {
  const all = guide.views.flatMap((view) => view.measure);
  const ids = guide.garments[outfit.sizeGuide] || guide.garments.other;
  return guide.groups
    .flatMap((group) => group.ids)
    .filter((id) => ids.includes(id) || (id === 'head' && outfit.cap))
    .map((id) => all.find((measure) => measure.id === id));
}

export function toCm(value, unit) {
  return unit === 'in' ? value * CONFIG.cmPerInch : value;
}

export function formatValue(cm, unit) {
  const value = unit === 'in' ? cm / CONFIG.cmPerInch : cm;
  return String(Math.round(value * 10) / 10);
}

export function isInRange(measure, cm) {
  return cm >= measure.min && cm <= measure.max;
}

export function isMeasured(measurements) {
  return Boolean(measurements) && Boolean(measurements.values) && Object.keys(measurements.values).length > 0;
}

export function buildMeasurementLines(guide, outfits, { unit, values }) {
  const needed = outfits.flatMap((outfit) => getMeasures(guide, outfit).map((measure) => measure.id));
  const measures = getMeasures(guide, { sizeGuide: 'other', cap: true }).filter((measure) => needed.includes(measure.id));
  const isAdded = (measure) => typeof values[measure.id] === 'number';
  const skipped = measures.filter((measure) => !isAdded(measure));
  if (skipped.length === measures.length) return ['Not added yet. I need help measuring.'];
  const lines = measures.filter(isAdded).map((measure) => measure.label + ': ' + formatValue(values[measure.id], unit) + ' ' + unit);
  return skipped.length ? lines.concat('Not added: ' + skipped.map((measure) => measure.label).join(', ')) : lines;
}

export function countSkipped(guide, outfit, { values }) {
  return getMeasures(guide, outfit).filter((measure) => typeof values[measure.id] !== 'number').length;
}

export function loadMeasurements() {
  const raw = window.localStorage.getItem(CONFIG.storageKey);
  const saved = raw ? JSON.parse(raw) : null;
  if (!isMeasured(saved)) return { unit: saved && saved.unit === 'in' ? 'in' : 'cm', values: {} };
  return { unit: saved.unit === 'in' ? 'in' : 'cm', values: { ...saved.values } };
}

export function saveMeasurements(measurements) {
  window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(measurements));
}
