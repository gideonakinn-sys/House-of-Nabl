import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from './utils/dom.js';
import { fetchProducts, getCollectionUrl, getImageSrc } from './utils/data.js';

const CONFIG = {
  newCount: 5,
  oldCount: 2,
  durationIn: 1,
  rise: 48,
  ease: 'power3.out',
  visibleShare: 0.15,
};

function shuffle(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickPhotos(products, featured, firstKey) {
  const first = products.find((product) => product.views.includes(firstKey));
  const others = products.filter((product) => product !== first);
  const isNew = (product) => product.collection === featured;
  const newCount = CONFIG.newCount - (first && isNew(first) ? 1 : 0);
  const oldCount = CONFIG.oldCount - (first && !isNew(first) ? 1 : 0);
  const recent = shuffle(others.filter(isNew)).slice(0, newCount);
  const older = shuffle(others.filter((product) => !isNew(product))).slice(0, oldCount);
  const photos = shuffle(recent.concat(older)).map((product) => ({
    id: product.id,
    name: product.name,
    key: shuffle(product.views)[0],
  }));
  return first ? [{ id: first.id, name: first.name, key: firstKey }].concat(photos) : photos;
}

function createPhoto(photo) {
  return [
    '<figure class="studio__item">',
      '<div class="studio__frame"><img class="look__img" data-product-id="' + photo.id + '" src="' + getImageSrc(photo.key) + '" alt="' + photo.name + '" loading="lazy" decoding="async" /></div>',
      '<figcaption class="studio__caption">' + photo.name + '</figcaption>',
    '</figure>',
  ].join('');
}

function initReveal(items) {
  if (prefersReducedMotion()) return;
  gsap.set(items, { opacity: 0, y: CONFIG.rise });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      gsap.to(entry.target, { opacity: 1, y: 0, duration: CONFIG.durationIn, ease: CONFIG.ease, overwrite: 'auto' });
    });
  }, { threshold: CONFIG.visibleShare });
  items.forEach((item) => observer.observe(item));
}

export async function initStudio() {
  const root = document.querySelector('.studio');
  if (!root) return;

  const data = await fetchProducts();
  if (!data || !data.studio) return;
  const products = data.products.filter((p) => p.views && p.views.length);
  if (!products.length) return;

  const firstKey = isMobile() ? data.studio.mobileFirst : null;
  root.innerHTML = [
    '<div class="studio__head">',
      '<h2 class="studio__title" id="studio-title">' + data.studio.title + '</h2>',
      '<a class="studio__link" href="' + getCollectionUrl(data, data.featured) + '">' + data.studio.cta + ' <svg class="studio__arrow" viewBox="0 0 32 16" aria-hidden="true"><path d="M0 8h30M23 1l7 7-7 7" /></svg></a>',
    '</div>',
    '<div class="studio__grid">' + pickPhotos(products, data.featured, firstKey).map(createPhoto).join('') + '</div>',
  ].join('');
  root.hidden = false;
  initReveal(root.querySelectorAll('.studio__item'));
}
