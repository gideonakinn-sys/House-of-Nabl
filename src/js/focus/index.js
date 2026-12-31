import gsap from 'gsap';
import { BACK_ICON, isMobile, lockScroll, unlockScroll } from '../utils/dom.js';
import { fetchProducts, getProductById, getImageSrc, getOutfitUrl } from '../utils/data.js';
import {
  getIsFocusActive, setIsFocusActive,
  getIsClosing, setIsClosing,
  getFocusData, setFocusData,
} from './state.js';
import { closeLayer, getLinkedOutfit, leavePage, openLayer } from '../layers.js';
import { createOverlay, animateOverlayIn, animateOverlayOut } from './overlay.js';
import { createClone, flipOut } from './clone.js';
import { alignGallery, createGallery, initGalleryScroll } from './gallery.js';
import { createPanelGroup } from './panel.js';
import { createIndicator, initIndicatorClicks } from './indicator.js';
import { createDesignerNote, positionNote, animateNoteIn, animateNoteOut } from './note.js';

const CONFIG = {
  durationEnter: 0.8,
  durationExit: 0.6,
  easeEnter: 'expo.out',
  easeExit: 'power2.inOut',
  pad: 32,
  mobileBreak: 769,
  sideBreak: 1176,
  galleryWidth: 400,
  panelWidth: 332,
  panelGap: 24,
  placeholderViews: 4,
};

function getGallerySources(img, product) {
  const heroSrc = img.getAttribute('src');
  if (!product || !product.views || !product.views.length) {
    return Array(CONFIG.placeholderViews).fill(heroSrc);
  }
  const sources = [product.imageKey].concat(product.views).map(getImageSrc);
  return Array.from(new Set([heroSrc].concat(sources)));
}

function getContentMaxWidth() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--max-width');
  const parsed = parseInt(raw, 10);
  return parsed || 1800;
}

function calculateTargetRect(rect) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let p = Math.min(vw, vh) * 0.06;
  let mw = vw - p * 2;
  let mh = vh - p * 2;
  mw = Math.min(mw, getContentMaxWidth() - CONFIG.pad * 2);

  const a = rect.width / rect.height;
  let w, h;
  if (a > mw / mh) { w = mw; h = mw / a; } else { h = mh; w = mh * a; }
  return { left: getGalleryCentre() - w / 2, top: (vh - h) / 2, width: w, height: h };
}

function getGallerySpace() {
  return window.innerWidth - CONFIG.pad * 2 - CONFIG.panelWidth - CONFIG.panelGap;
}

function getGalleryCentre() {
  if (window.innerWidth >= CONFIG.sideBreak) return window.innerWidth / 2;
  return CONFIG.pad + getGallerySpace() / 2;
}

function getShownRect(rect) {
  const scale = Math.min(1, Math.min(CONFIG.galleryWidth, getGallerySpace()) / rect.width);
  const width = rect.width * scale;
  const height = rect.height * scale;
  return {
    left: rect.left + (rect.width - width) / 2,
    top: rect.top + (rect.height - height) / 2,
    width,
    height,
  };
}

function computeMobileTarget(img, gallery) {
  const box = gallery.getBoundingClientRect();
  return { left: box.left, top: box.top, width: box.width, height: box.height };
}

function replaceLogoWithClose(closeHandler) {
  const logoLink = document.querySelector('.header__logo-link');
  if (!logoLink) return null;
  const origEl = logoLink;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'header__logo-link back-btn hero__focus-close-btn';
  closeBtn.setAttribute('aria-label', 'Back');
  closeBtn.innerHTML = BACK_ICON;
  closeBtn.addEventListener('click', closeHandler);

  origEl.replaceWith(closeBtn);
  return origEl;
}

function restoreLogo(origEl) {
  if (!origEl) return;
  const current = document.querySelector('.header__logo-link');
  if (current) current.replaceWith(origEl);
}

function cleanup() {
  const d = getFocusData();
  if (!d) return;

  window.removeEventListener('resize', syncFocusGeometry);
  if (window.visualViewport) window.visualViewport.removeEventListener('resize', syncFocusGeometry);

  d.clone.remove();
  if (d.indicator) d.indicator.remove();
  d.overlay.remove();
  if (d.contentWrapper) d.contentWrapper.remove();

  d.allImages.forEach((other) => {
    gsap.killTweensOf(other);
    gsap.set(other, { opacity: 1, clearProps: 'pointerEvents' });
  });

  d.img.tabIndex = d.origTabIndex;
  d.img.focus();

  restoreLogo(d.origLogoEl);
  unlockScroll();
  setIsFocusActive(false);
  setIsClosing(false);
  setFocusData(null);
}

function closeFocus() {
  if (!getFocusData() || getIsClosing()) return;
  setIsClosing(true);
  closeLayer(closeFocus);

  const d = getFocusData();
  document.title = d.pageTitle;

  gsap.killTweensOf(d.clone);
  gsap.killTweensOf(d.gallery);
  gsap.killTweensOf(d.overlay);
  if (d.panelGroup) {
    if (isMobile()) {
      gsap.killTweensOf(d.panelGroup.panel);
      gsap.killTweensOf(d.panelGroup.btn);
    } else {
      gsap.killTweensOf(d.panelGroup.wrapper);
    }
  }

  if (d.note) animateNoteOut(d.note);

  gsap.to(d.gallery, {
    opacity: 0, duration: 0.2, overwrite: 'auto',
  });

  animateOverlayOut(d.overlay);

  if (d.panelGroup) {
    if (isMobile()) {
      gsap.to(d.panelGroup.panel, {
        y: 16, opacity: 0,
        duration: 0.25, ease: 'power2.out', overwrite: 'auto',
      });
      gsap.to(d.panelGroup.btn, {
        y: 10, opacity: 0,
        duration: 0.25, ease: 'power2.out', overwrite: 'auto',
      });
    } else {
      gsap.to(d.panelGroup.wrapper, {
        transform: 'translateY(100%)',
        opacity: 0,
        duration: 0.25, ease: 'power2.out', overwrite: 'auto',
      });
    }
  }

  d.allImages.forEach((other) => {
    if (other !== d.img) {
      gsap.killTweensOf(other);
      gsap.to(other, {
        opacity: 1,
        duration: 0.4,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  });

  if (d.indicator && isMobile()) {
    gsap.to(d.indicator, { opacity: 0, duration: 0.2, overwrite: 'auto' });
  }

  flipOut(d.clone, CONFIG, cleanup, isMobile() ? d.firstSize : null);
}

function syncFocusGeometry() {
  const d = getFocusData();
  if (!d || getIsClosing()) return;

  const firstRect = d.img.getBoundingClientRect();
  const lastRect = isMobile()
    ? computeMobileTarget(d.img, d.gallery)
    : calculateTargetRect(firstRect);

  const cloneRect = isMobile() ? lastRect : getShownRect(lastRect);
  const sx = cloneRect.width / firstRect.width;
  const sy = cloneRect.height / firstRect.height;
  const dx = cloneRect.left - firstRect.left;
  const dy = cloneRect.top - firstRect.top;

  if (isMobile()) {
    alignGallery(d.gallery);
    gsap.set(d.clone, { x: lastRect.left - parseFloat(d.clone.style.left), y: lastRect.top - parseFloat(d.clone.style.top), scaleX: 1, scaleY: 1, width: lastRect.width, height: lastRect.height });
    return;
  }

  gsap.set(d.clone, { x: dx, y: dy, scaleX: sx, scaleY: sy });

  d.gallery.style.top = lastRect.top + 'px';
  d.gallery.style.maxHeight = (window.innerHeight - CONFIG.pad * 2) + 'px';
  d.gallery.querySelectorAll('.hero__focus-gallery-img').forEach((im) => {
    im.style.width = lastRect.width + 'px';
    im.style.height = lastRect.height + 'px';
  });

  if (d.note && d.panelGroup) {
    positionNote(d.note, d.contentWrapper, d.panelGroup);
  }
}

async function openFocus(img) {
  if (getIsFocusActive()) return;
  setIsFocusActive(true);

  gsap.killTweensOf(img);
  gsap.set(img, { scale: 1, opacity: 1 });

  const firstRect = img.getBoundingClientRect();

  const origTabIndex = img.tabIndex;
  img.tabIndex = -1;
  img.focus();

  const productData = await fetchProducts();
  const product = img.dataset.productId ? getProductById(productData, img.dataset.productId) : null;

  const overlay = createOverlay();
  document.body.appendChild(overlay);

  const contentWrapper = document.createElement('div');
  contentWrapper.className = 'hero__focus-content';
  if (isMobile()) contentWrapper.setAttribute('data-lenis-prevent', '');
  document.body.appendChild(contentWrapper);

  const sources = getGallerySources(img, product);

  let lastRect;
  let gallery;

  if (isMobile()) {
    gallery = createGallery(sources, product ? product.name : '', null);
    contentWrapper.appendChild(gallery);
    lastRect = computeMobileTarget(img, gallery);
  } else {
    lastRect = calculateTargetRect(firstRect);
    gallery = createGallery(sources, product ? product.name : '', lastRect);
    contentWrapper.appendChild(gallery);
  }

  const cloneRect = isMobile() ? lastRect : getShownRect(lastRect);
  const sx = cloneRect.width / firstRect.width;
  const sy = cloneRect.height / firstRect.height;
  const dx = cloneRect.left - firstRect.left;
  const dy = cloneRect.top - firstRect.top;

  initGalleryScroll(gallery, getFocusData);

  if (!isMobile()) {
    gallery.addEventListener('click', (e) => {
      if (!e.target.closest('img')) closeFocus();
    });
  }

  const indicator = sources.length < 2 ? null : createIndicator(sources);
  if (indicator) {
    contentWrapper.appendChild(indicator);
    initIndicatorClicks(indicator, gallery);
  }

  const clone = createClone(img, firstRect, product ? product.name : '');
  document.body.appendChild(clone);

  const panelGroup = product ? createPanelGroup(product, productData.palette) : null;

  if (panelGroup) {
    if (isMobile()) {
      contentWrapper.appendChild(panelGroup.panel);
      contentWrapper.appendChild(panelGroup.btn);
    } else {
      contentWrapper.appendChild(panelGroup.wrapper);
    }
  }

  const note = !isMobile() && product && product.note ? createDesignerNote(product) : null;
  if (note) {
    contentWrapper.appendChild(note);
  }

  const allImages = Array.from(document.querySelectorAll('.look__img'));
  allImages.forEach((other) => {
    if (other !== img) {
      gsap.killTweensOf(other);
      gsap.to(other, {
        opacity: 0,
        duration: 0.35,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  });

  gsap.set(img, { scale: 1, opacity: 0 });

  const origLogoEl = replaceLogoWithClose(closeFocus);

  lockScroll();

  if (panelGroup) {
    overlay.setAttribute('aria-labelledby', 'focus-panel-title');
  }

  const pageTitle = document.title;

  setFocusData({
    img,
    pageTitle,
    clone,
    gallery,
    indicator,
    overlay,
    contentWrapper,
    panelGroup,
    note,
    allImages,
    origLogoEl,
    origTabIndex,
    product,
    firstSize: { width: firstRect.width, height: firstRect.height },
  });

  openLayer(closeFocus, product ? product.id : null);
  if (product) document.title = product.name + ' \u2014 Nabl';

  window.addEventListener('resize', syncFocusGeometry);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', syncFocusGeometry);

  animateOverlayIn(overlay);

  gsap.set(clone, { transformOrigin: '0 0' });
  const flipIn = isMobile()
    ? { x: dx, y: dy, width: lastRect.width, height: lastRect.height, objectPosition: window.getComputedStyle(gallery.firstElementChild).objectPosition }
    : { x: dx, y: dy, scaleX: sx, scaleY: sy };
  gsap.to(clone, {
    ...flipIn,
    duration: CONFIG.durationEnter,
    ease: CONFIG.easeEnter,
    overwrite: 'auto',
    onComplete: () => {
      gsap.to(clone, { opacity: 0, duration: 0.2, overwrite: 'auto' });
      gsap.to(gallery, { opacity: 1, duration: 0.3, overwrite: 'auto' });
    },
  });

  if (panelGroup) {
    if (isMobile()) {
      gsap.to(panelGroup.panel, {
        y: 0, opacity: 1,
        duration: 0.5, ease: 'power2.out', delay: 0.15, overwrite: 'auto',
      });
      gsap.to(panelGroup.btn, {
        y: 0, opacity: 1,
        duration: 0.5, ease: 'power2.out', delay: 0.2, overwrite: 'auto',
      });
    } else {
      gsap.to(panelGroup.wrapper, {
        transform: 'translateY(0)',
        opacity: 1,
        duration: 0.5, ease: 'power2.out', delay: 0.15, overwrite: 'auto',
        onComplete: () => {
          if (note) {
            positionNote(note, contentWrapper, panelGroup);
            animateNoteIn(note);
          }
        },
      });
    }
  }

  overlay.addEventListener('click', closeFocus);
}

export async function openLinkedOutfit() {
  const id = getLinkedOutfit();
  if (!id || !getProductById(await fetchProducts(), id)) return;

  const img = Array.from(document.querySelectorAll('.look__img')).find((el) => el.dataset.productId === id && el.getClientRects().length);
  if (!img) {
    leavePage(getOutfitUrl(id));
    return;
  }
  const { top, bottom, left, right } = img.getBoundingClientRect();
  const isOnScreen = top < window.innerHeight && bottom > 0 && left < window.innerWidth && right > 0;
  if (!isOnScreen) img.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  openFocus(img);
}

export function initFocus() {
  document.addEventListener('click', (e) => {
    const img = e.target.closest('.look__img');
    if (img && !getIsFocusActive()) {
      openFocus(img);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && getIsFocusActive()) {
      closeFocus();
    }
  });
}
