import { scrollGalleryTo } from './gallery.js';

export function createIndicator(src, count) {
  const el = document.createElement('div');
  el.className = 'hero__focus-indicator';

  const label = document.createElement('span');
  label.className = 'hero__focus-indicator-label';
  label.textContent = 'Scroll';

  const counter = document.createElement('span');
  counter.className = 'hero__focus-indicator-counter';
  counter.textContent = '01/' + String(count || 1).padStart(2, '0');

  const thumbs = document.createElement('div');
  thumbs.className = 'hero__focus-indicator-thumbs';
  const total = count || 1;
  for (let i = 0; i < total; i++) {
    const t = document.createElement('button');
    t.type = 'button';
    t.className = 'hero__focus-indicator-thumb' + (i === 0 ? ' active' : '');
    if (i === 0) t.setAttribute('aria-current', 'true');
    t.setAttribute('aria-label', 'Scroll to image ' + (i + 1));
    t.style.cssText = 'background-image:url(' + src + ');background-size:cover;background-position:center;';
    thumbs.appendChild(t);
  }

  el.appendChild(label);
  el.appendChild(counter);
  el.appendChild(thumbs);
  return el;
}

export function initIndicatorClicks(indicator, gallery) {
  const thumbImages = gallery.querySelectorAll('img');
  indicator.querySelectorAll('.hero__focus-indicator-thumb').forEach((t, i) => {
    t.addEventListener('click', () => {
      if (thumbImages[i]) {
        scrollGalleryTo(gallery, thumbImages[i]);
      }
    });
  });
}
