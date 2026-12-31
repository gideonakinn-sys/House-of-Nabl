import { scrollToElement } from './smoothScroll.js';
import { leavePage } from './layers.js';

export function getHashTarget() {
  const id = window.location.hash.slice(1);
  return id ? document.getElementById(id) : null;
}

function goToSection(e, id) {
  const target = document.getElementById(id);
  if (!target) return false;
  e.preventDefault();
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  scrollToElement(target);
  return true;
}

function onNavClick(e) {
  const link = e.target.closest('a[href]');
  if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (link.target || link.origin !== window.location.origin) return;
  if (link.dataset.section && goToSection(e, link.dataset.section)) return;

  if (link.pathname === window.location.pathname) {
    if (link.hash || link.search !== window.location.search) return;
    e.preventDefault();
    scrollToElement(document.body);
    return;
  }
  e.preventDefault();
  leavePage(link.href);
}

export function initNav() {
  document.addEventListener('click', onNavClick);
}
