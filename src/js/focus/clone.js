import gsap from 'gsap';
import { prefersReducedMotion } from '../utils/dom.js';

export function createClone(img, rect, alt) {
  const el = img.cloneNode(true);
  el.className = 'hero__focus-image';
  if (alt) el.setAttribute('alt', alt);
  el.style.left = rect.left + 'px';
  el.style.top = rect.top + 'px';
  el.style.width = rect.width + 'px';
  el.style.height = rect.height + 'px';
  el.style.zIndex = '102';
  return el;
}

export function flipOut(clone, config, onComplete, size) {
  gsap.set(clone, { opacity: 1 });
  const rest = { x: 0, y: 0, scaleX: 1, scaleY: 1 };
  if (size) {
    rest.width = size.width;
    rest.height = size.height;
    rest.objectPosition = '50% 50%';
  }
  if (prefersReducedMotion()) {
    gsap.set(clone, rest);
    if (onComplete) onComplete();
    return;
  }
  gsap.to(clone, {
    ...rest,
    duration: config.durationExit,
    ease: config.easeExit,
    transformOrigin: '0 0',
    overwrite: 'auto',
    onComplete: onComplete,
  });
}
