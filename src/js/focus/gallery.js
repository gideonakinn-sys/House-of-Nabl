import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from '../utils/dom.js';
import { haptic } from '../utils/haptics.js';

const CONFIG = {
  pad: 32,
  inactiveScale: 0.8,
  activeReach: 0.9,
  dragStart: 6,
  swipeShare: 0.15,
  swipeSpeed: 0.3,
  slideDuration: 0.45,
};

function createSlide(src, alt, index) {
  const im = document.createElement('img');
  im.setAttribute('src', src);
  im.decoding = 'async';
  im.draggable = false;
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

function slideTo(gallery, index) {
  const last = gallery.children.length - 1;
  const target = Math.min(last, Math.max(0, index));
  gallery.dataset.slide = target;
  gsap.to(gallery, {
    scrollLeft: target * gallery.clientWidth,
    duration: prefersReducedMotion() ? 0 : CONFIG.slideDuration,
    ease: 'power3.out',
    overwrite: 'auto',
  });
}

function initSwipe(gallery) {
  let drag = null;

  function finish(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { isSliding, startX, startTime, slide } = drag;
    drag = null;
    if (!isSliding) return;
    const moved = startX - e.clientX;
    const isSwipe = Math.abs(moved) > gallery.clientWidth * CONFIG.swipeShare
      || Math.abs(moved) / (e.timeStamp - startTime) > CONFIG.swipeSpeed;
    slideTo(gallery, slide + (e.type === 'pointerup' && isSwipe ? Math.sign(moved) : 0));
  }

  gallery.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: e.timeStamp,
      startLeft: gallery.scrollLeft,
      slide: Number(gallery.dataset.slide || 0),
      isSliding: false,
    };
  });

  gallery.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.startX;
    if (!drag.isSliding) {
      if (Math.abs(dx) < CONFIG.dragStart || Math.abs(dx) < Math.abs(e.clientY - drag.startY)) return;
      drag.isSliding = true;
      gsap.killTweensOf(gallery, 'scrollLeft');
      gallery.setPointerCapture(e.pointerId);
    }
    gallery.scrollLeft = drag.startLeft - dx;
  });

  gallery.addEventListener('pointerup', finish);
  gallery.addEventListener('pointercancel', finish);
}

export function alignGallery(gallery) {
  gsap.killTweensOf(gallery, 'scrollLeft');
  gallery.scrollLeft = Number(gallery.dataset.slide || 0) * gallery.clientWidth;
}

export function scrollGalleryTo(gallery, imageEl) {
  if (isSideways(gallery)) {
    slideTo(gallery, Array.from(gallery.children).indexOf(imageEl));
    return;
  }
  const targetTop = imageEl.offsetTop - (gallery.clientHeight - imageEl.offsetHeight) / 2;
  gallery.scrollTo({ top: targetTop, behavior: 'smooth' });
}

export function initGalleryScroll(gallery, getFocusData) {
  let rafId = null;
  let lastIdx = 0;
  const images = gallery.querySelectorAll('img');

  if (isSideways(gallery)) {
    initSwipe(gallery);
  } else {
    images.forEach((im) => {
      im.style.cursor = 'pointer';
      im.addEventListener('click', () => {
        scrollGalleryTo(gallery, im);
      });
    });
  }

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
