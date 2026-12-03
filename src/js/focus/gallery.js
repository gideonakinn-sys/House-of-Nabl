import gsap from 'gsap';
import { isMobile } from '../utils/dom.js';
import { haptic } from '../utils/haptics.js';

const CONFIG = {
  pad: 32,
  inactiveScale: 0.8,
  activeReach: 0.9,
};

function createSlide(src, alt, index) {
  const im = document.createElement('img');
  im.setAttribute('src', src);
  im.decoding = 'async';
  if (alt) im.setAttribute('alt', index === 0 ? alt : alt + ', view ' + (index + 1));
  im.classList.add('hero__focus-gallery-img');
  return im;
}

export function createGallery(sources, alt, targetRect) {
  const el = document.createElement('div');
  el.className = 'hero__focus-gallery';
  el.setAttribute('data-lenis-prevent', '');

  if (isMobile()) {
    el.classList.add('hero__focus-gallery--mobile');
    sources.forEach((src, i) => {
      const im = createSlide(src, alt, i);
      im.classList.add('hero__focus-gallery-img--mobile');
      el.appendChild(im);
    });
  } else {
    el.classList.add('hero__focus-gallery--desktop');
    el.style.top = targetRect.top + 'px';
    el.style.maxHeight = (window.innerHeight - CONFIG.pad * 2) + 'px';
    sources.forEach((src, i) => {
      const im = createSlide(src, alt, i);
      im.classList.add('hero__focus-gallery-img--desktop');
      im.style.width = targetRect.width + 'px';
      im.style.height = targetRect.height + 'px';
      el.appendChild(im);
    });
  }

  return el;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function isSideways(gallery) {
  return gallery.classList.contains('hero__focus-gallery--mobile');
}

export function scrollGalleryTo(gallery, imageEl) {
  if (isSideways(gallery)) {
    gallery.scrollTo({ left: imageEl.offsetLeft - gallery.firstElementChild.offsetLeft, behavior: 'smooth' });
    return;
  }
  const targetTop = imageEl.offsetTop - (gallery.clientHeight - imageEl.offsetHeight) / 2;
  gallery.scrollTo({ top: targetTop, behavior: 'smooth' });
}

export function initGalleryScroll(gallery, getFocusData) {
  let rafId = null;
  let lastIdx = 0;
  const images = gallery.querySelectorAll('img');

  images.forEach((im) => {
    im.style.cursor = 'pointer';
    im.addEventListener('click', () => {
      scrollGalleryTo(gallery, im);
    });
  });

  function update() {
    let activeIdx = 0;

    if (isSideways(gallery)) {
      activeIdx = Math.min(images.length - 1, Math.max(0, Math.round(gallery.scrollLeft / (gallery.clientWidth || 1))));
      if (activeIdx !== lastIdx) haptic('swipe');
      lastIdx = activeIdx;
    } else {
      const maxScroll = gallery.scrollHeight - gallery.clientHeight;
      const top = gallery.scrollTop;
      let best = -1;
      const states = Array.from(images).map((im, i) => {
        const h = im.offsetHeight || 1;
        const rest = Math.min(Math.max(im.offsetTop - gallery.firstElementChild.offsetTop - (gallery.clientHeight - h) / 2, 0), Math.max(maxScroll, 0));
        const t = smoothstep(1 - Math.min(Math.abs(top - rest) / (h * CONFIG.activeReach), 1));
        if (t > best) {
          best = t;
          activeIdx = i;
        }
        return CONFIG.inactiveScale + (1 - CONFIG.inactiveScale) * t;
      });
      images.forEach((im, i) => {
        im.style.transform = 'scale(' + states[i] + ')';
      });
    }

    const fd = getFocusData();
    if (fd && fd.indicator) {
      const thumbs = fd.indicator.querySelectorAll('.hero__focus-indicator-thumb');
      thumbs.forEach((t, i) => {
        t.classList.toggle('active', i === activeIdx);
        if (i === activeIdx) {
          t.setAttribute('aria-current', 'true');
        } else {
          t.removeAttribute('aria-current');
        }
      });
      const ctr = fd.indicator.querySelector('.hero__focus-indicator-counter');
      if (ctr) ctr.textContent = String(activeIdx + 1).padStart(2, '0') + '/' + String(images.length).padStart(2, '0');
    }

    rafId = null;
  }

  gallery.addEventListener('scroll', () => {
    if (!rafId) {
      rafId = requestAnimationFrame(update);
    }
  });

  requestAnimationFrame(update);
}
