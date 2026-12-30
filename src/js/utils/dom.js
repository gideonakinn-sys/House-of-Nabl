const MOBILE_BREAK = 769;

export const BACK_ICON = '<svg class="back-btn__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4M11 5l-7 7 7 7" /></svg>';

export function isMobile() {
  return window.innerWidth < MOBILE_BREAK;
}

export function lockScroll() {
  const scrollbarW = window.innerWidth - document.documentElement.clientWidth;
  document.body.style.paddingRight = scrollbarW + 'px';
  document.body.classList.add('focus-active');
}

export function unlockScroll() {
  document.body.classList.remove('focus-active');
  document.body.style.paddingRight = '';
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function formatPrice(num) {
  if (!num) return '';
  return 'From \u20A6' + num.toLocaleString('en-NG');
}

export function escapeHtml(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return text.replace(/[&<>"]/g, (char) => entities[char]);
}
