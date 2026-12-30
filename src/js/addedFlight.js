import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';
import { haptic } from './utils/haptics.js';

const CONFIG = {
  delay: 0.05,
  stitch: 0.45,
  fly: 0.4,
  pieces: 14,
  landScale: 0.1,
  stitchPath: 'M75 6H138A6 6 0 0 1 144 12V188A6 6 0 0 1 138 194H12A6 6 0 0 1 6 188V12A6 6 0 0 1 12 6Z',
  fallbackColour: '#A4674C',
  accents: ['#A4674C', '#DCC9A3'],
};

let current = null;

function getCentre(el) {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function getStart() {
  const gallery = document.querySelector('.hero__focus-gallery');
  return {
    x: gallery ? getCentre(gallery).x : window.innerWidth / 2,
    y: window.innerHeight / 2,
  };
}

function createLayer(src) {
  const layer = document.createElement('div');
  layer.className = 'added';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = [
    '<div class="added__mover">',
      '<div class="added__card">',
        '<img class="added__photo" src="' + src + '" alt="" />',
        '<svg class="added__stitch" viewBox="0 0 150 200">',
          '<mask id="added-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="150" height="200"><path class="added__reveal" d="' + CONFIG.stitchPath + '" pathLength="1" /></mask>',
          '<path class="added__thread" d="' + CONFIG.stitchPath + '" mask="url(#added-mask)" />',
          '<g class="added__needle"><path d="M-15 0L9 -1.5L15 0L9 1.5Z" /></g>',
        '</svg>',
      '</div>',
    '</div>',
  ].join('');
  document.body.appendChild(layer);
  return layer;
}

function moveNeedle(needle, path, length, progress) {
  const at = path.getPointAtLength(length * progress);
  const next = path.getPointAtLength(Math.min(length, length * progress + 1));
  const last = path.getPointAtLength(Math.max(0, length * progress - 1));
  const angle = Math.atan2(next.y - last.y, next.x - last.x) * 180 / Math.PI;
  needle.setAttribute('transform', 'translate(' + at.x + ' ' + at.y + ') rotate(' + angle + ')');
}

function burst(layer, target, colour) {
  const { x, y } = getCentre(target);
  const colours = [colour, colour].concat(CONFIG.accents);
  const timeline = gsap.timeline();
  for (let i = 0; i < CONFIG.pieces; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'added__piece';
    piece.style.backgroundColor = colours[i % colours.length];
    layer.appendChild(piece);
    const reach = gsap.utils.random(-90, 60);
    const duration = gsap.utils.random(0.6, 0.9);
    gsap.set(piece, { x, y, scale: gsap.utils.random(0.6, 1.2), rotation: gsap.utils.random(0, 180) });
    timeline.to(piece, { x: x + reach, rotation: '+=' + gsap.utils.random(-300, 300), rotationX: gsap.utils.random(180, 540), duration, ease: 'power2.out' }, 0);
    timeline.to(piece, { y: y + gsap.utils.random(70, 170), duration, ease: 'back.in(1.4)' }, 0);
    timeline.to(piece, { opacity: 0, duration: 0.25 }, duration - 0.25);
  }
  return timeline;
}

function finishCurrent() {
  if (!current) return;
  const { timeline, layer, land } = current;
  current = null;
  timeline.kill();
  layer.remove();
  land();
}

export function playAdded({ src, colour, target, onLand }) {
  finishCurrent();
  if (!target || prefersReducedMotion()) {
    onLand();
    return;
  }

  const layer = createLayer(src);
  const mover = layer.querySelector('.added__mover');
  const card = layer.querySelector('.added__card');
  const thread = layer.querySelector('.added__thread');
  const needle = layer.querySelector('.added__needle');
  const length = thread.getTotalLength();
  const start = getStart();
  const stitch = { progress: 0 };
  let hasLanded = false;

  const land = () => {
    if (hasLanded) return;
    hasLanded = true;
    onLand();
  };

  const timeline = gsap.timeline({
    delay: CONFIG.delay,
    onComplete: () => {
      layer.remove();
      if (current && current.layer === layer) current = null;
    },
  });
  current = { timeline, layer, land };

  gsap.set(mover, { x: start.x, y: start.y });
  gsap.set(card, { xPercent: -50, yPercent: -50, scale: 0.5, rotation: -10, opacity: 0 });
  moveNeedle(needle, thread, length, 0);

  timeline
    .to(card, { opacity: 1, duration: 0.1 })
    .to(card, { scale: 1, rotation: -3, duration: 0.3, ease: 'back.out(1.8)' }, 0)
    .to(stitch, {
      progress: 1,
      duration: CONFIG.stitch,
      ease: 'power1.inOut',
      onUpdate: () => {
        layer.querySelector('.added__reveal').style.strokeDashoffset = 1 - stitch.progress;
        moveNeedle(needle, thread, length, stitch.progress);
      },
    }, 0.12)
    .to(needle, { opacity: 0, duration: 0.08 })
    .to(card, { scaleX: 1.06, scaleY: 0.92, duration: 0.08, ease: 'power2.out' }, '<')
    .addLabel('fly')
    .call(() => {
      const end = getCentre(target);
      haptic('swipe');
      gsap.to(mover, { x: end.x, duration: CONFIG.fly, ease: 'sine.inOut' });
      gsap.to(mover, { y: end.y, duration: CONFIG.fly, ease: 'power2.in' });
    }, null, 'fly')
    .to(card, { scaleX: CONFIG.landScale, scaleY: CONFIG.landScale, rotation: 24, duration: CONFIG.fly, ease: 'sine.inOut' }, 'fly')
    .to(card, { opacity: 0, duration: 0.1 }, 'fly+=' + (CONFIG.fly - 0.06))
    .call(() => {
      land();
      haptic('light');
      gsap.fromTo(target, { scale: 1.3 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)', overwrite: 'auto', clearProps: 'transform' });
      burst(layer, target, colour || CONFIG.fallbackColour);
    }, null, 'fly+=' + CONFIG.fly)
    .to({}, { duration: 0.95 });
}
