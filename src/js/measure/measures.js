const CONFIG = {
  storageKey: 'nabl-measurements',
  cmPerInch: 2.54,
};

export function getMeasures(guide, garment) {
  const all = guide.views.flatMap((view) => view.measure);
  const ids = guide.garments[garment] || guide.garments.native;
  return ids.map((id) => all.find((measure) => measure.id === id)).filter(Boolean);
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

export function buildMeasurementLines(guide, garment, { unit, values }) {
  return getMeasures(guide, garment)
    .filter((measure) => typeof values[measure.id] === 'number')
    .map((measure) => measure.label + ': ' + formatValue(values[measure.id], unit) + ' ' + unit);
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
