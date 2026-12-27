import { scrollToElement } from './smoothScroll.js';

export function getHashTarget() {
  const id = window.location.hash.slice(1);
  return id ? document.getElementById(id) : null;
}

function onNavClick(e) {
  const link = e.target.closest('a[data-section]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const target = document.getElementById(link.dataset.section);
  if (!target) return;
  e.preventDefault();
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  scrollToElement(target);
}

export function initNav() {
  document.addEventListener('click', onNavClick);
}
