import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';
import { closeLayer, openLayer } from './layers.js';

const CONFIG = {
  durationOpen: 0.45,
  durationClose: 0.3,
  easeOpen: 'power3.out',
  easeClose: 'power2.inOut',
  offsetY: -16,
};

export function initMobileMenu() {
  const btn = document.querySelector('.header__menu-btn');
  const menu = document.querySelector('.mobile-menu');
  if (!btn || !menu) return;

  const panel = menu.querySelector('.mobile-menu__panel');

  let isOpen = false;

  gsap.set(panel, { opacity: 0, y: CONFIG.offsetY, visibility: 'hidden' });

  function setActive(open) {
    isOpen = open;
    btn.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
  }

  function openMenu() {
    if (isOpen) return;
    setActive(true);
    openLayer(closeMenu);
    panel.style.visibility = 'visible';

    const closeBtn = menu.querySelector('.mobile-menu__close');
    if (closeBtn) closeBtn.focus();

    if (prefersReducedMotion()) {
      gsap.set(panel, { opacity: 1, y: 0 });
      return;
    }
    gsap.to(panel, {
      opacity: 1,
      y: 0,
      duration: CONFIG.durationOpen,
      ease: CONFIG.easeOpen,
      overwrite: 'auto',
    });
  }

  function closeMenu() {
    if (!isOpen) return;
    setActive(false);
    closeLayer(closeMenu);

    if (prefersReducedMotion()) {
      gsap.set(panel, { opacity: 0, y: CONFIG.offsetY, visibility: 'hidden' });
      return;
    }
    gsap.to(panel, {
      opacity: 0,
      y: CONFIG.offsetY,
      duration: CONFIG.durationClose,
      ease: CONFIG.easeClose,
      overwrite: 'auto',
      onComplete: () => {
        panel.style.visibility = 'hidden';
      },
    });
  }

  btn.addEventListener('click', () => {
    if (isOpen) closeMenu();
    else openMenu();
  });

  menu.querySelectorAll('.mobile-menu__close, .mobile-menu__item').forEach((el) => {
    el.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeMenu();
  });
}