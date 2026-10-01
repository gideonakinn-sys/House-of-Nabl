import gsap from 'gsap';
import { prefersReducedMotion } from '../utils/dom.js';

const CONFIG = {
  maxRotate: 10,
  duration: 0.5,
  ease: 'power3.out',
  translateZ: 30,
  gleamOpacity: 0.55,
  perspective: 900,
};

function setupTilt(img) {
  const wrapper = document.createElement('div');
  wrapper.className = 'hero__tilt';

  const gleam = document.createElement('div');
  gleam.className = 'hero__tilt-gleam';

  img.parentNode.insertBefore(wrapper, img);
  wrapper.appendChild(img);
  wrapper.appendChild(gleam);

  gsap.set(wrapper, { transformPerspective: CONFIG.perspective });

  const rotateX = gsap.quickTo(wrapper, 'rotationX', { duration: CONFIG.duration, ease: CONFIG.ease });
  const rotateY = gsap.quickTo(wrapper, 'rotationY', { duration: CONFIG.duration, ease: CONFIG.ease });
  const translateZ = gsap.quickTo(wrapper, 'z', { duration: CONFIG.duration, ease: CONFIG.ease });

  wrapper.addEventListener('pointermove', (e) => {
    if (document.body.classList.contains('focus-active')) return;

    const rect = wrapper.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (px - 0.5) * 2;
    const ry = (py - 0.5) * 2;

    rotateX(-ry * CONFIG.maxRotate);
    rotateY(rx * CONFIG.maxRotate);

    gleam.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
    gleam.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
  });

  wrapper.addEventListener('pointerenter', () => {
    if (document.body.classList.contains('focus-active')) return;
    translateZ(CONFIG.translateZ);
    gsap.to(gleam, {
      opacity: CONFIG.gleamOpacity,
      duration: CONFIG.duration,
      ease: CONFIG.ease,
      overwrite: 'auto',
    });
  });

  wrapper.addEventListener('pointerleave', () => {
    if (document.body.classList.contains('focus-active')) return;
    rotateX(0);
    rotateY(0);
    translateZ(0);
    gsap.to(gleam, {
      opacity: 0,
      duration: CONFIG.duration,
      ease: CONFIG.ease,
      overwrite: 'auto',
    });
  });
}

export function initTilt(scope) {
  const targets = document.querySelectorAll(scope || '.hero__img');
  if (!targets.length) return;

  const mediaQuery = window.matchMedia('(pointer: fine)');
  if (!mediaQuery.matches) return;

  if (prefersReducedMotion()) return;

  targets.forEach(setupTilt);
}