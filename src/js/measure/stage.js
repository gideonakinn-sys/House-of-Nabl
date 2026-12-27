import gsap from 'gsap';
import { isMobile, prefersReducedMotion } from '../utils/dom.js';
import { createFigure, drawFigure, getShape, measureFigure } from './figure.js';

const CONFIG = {
  duration: 1,
  shapeDuration: 0.7,
  shapeEase: 'power2.out',
  ease: 'power3.inOut',
  gutter: 168,
  gutterMobile: 92,
  gutterY: 36,
  edge: 12,
  tagGap: 8,
  leader: 28,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function spread(tags, height) {
  const sorted = tags.slice().sort((a, b) => a.wanted - b.wanted);
  let floor = CONFIG.edge;
  sorted.forEach((tag) => {
    tag.top = Math.max(floor, tag.wanted - tag.height / 2);
    floor = tag.top + tag.height + CONFIG.tagGap;
  });
  let ceiling = height - CONFIG.edge;
  sorted.reverse().forEach((tag) => {
    tag.top = Math.min(tag.top, ceiling - tag.height);
    ceiling = tag.top - CONFIG.tagGap;
  });
}

export function createStage(host, measures, onPick) {
  const ids = measures.map((measure) => measure.id);
  host.innerHTML = [
    createFigure(ids),
    '<svg class="measure__leaders" aria-hidden="true"><path class="measure__frame" />' + ids.map((id) => '<path class="measure__leader" data-leader="' + id + '" />').join('') + '</svg>',
    measures.map((measure) => '<button type="button" class="measure__tag" data-tag="' + measure.id + '"><span>' + measure.label + '</span><span class="measure__tag-value"></span></button>').join(''),
  ].join('');

  const figure = host.querySelector('.measure__figure');
  const leaders = host.querySelector('.measure__leaders');
  const guides = host.querySelector('.measure__guides');
  const frame = host.querySelector('.measure__frame');
  const shape = getShape({});
  let target = { ...shape };
  let geometry = drawFigure(figure, shape);
  const [startX, startY, startW, startH] = geometry.overview;
  const camera = { x: startX, y: startY, w: startW, h: startH, out: 1 };
  const tags = ids.map((id) => ({
    id,
    el: host.querySelector('[data-tag="' + id + '"]'),
    mark: host.querySelector('[data-mark="' + id + '"]'),
    leader: host.querySelector('[data-leader="' + id + '"]'),
    near: 0,
    shown: 1,
  }));
  let active = null;

  function drawFrame(width, height) {
    const inset = isMobile() ? 8 : 24;
    const arm = isMobile() ? 22 : 32;
    const right = width - inset;
    const bottom = height - inset;
    frame.setAttribute('d', [
      'M' + inset + ' ' + (inset + arm) + ' V' + inset + ' H' + (inset + arm),
      'M' + (right - arm) + ' ' + inset + ' H' + right + ' V' + (inset + arm),
      'M' + right + ' ' + (bottom - arm) + ' V' + bottom + ' H' + (right - arm),
      'M' + (inset + arm) + ' ' + bottom + ' H' + inset + ' V' + (bottom - arm),
    ].join(''));
  }

  function render() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;

    const gutter = (isMobile() ? CONFIG.gutterMobile : CONFIG.gutter) * camera.out;
    const gutterY = CONFIG.gutterY * camera.out;
    const scale = Math.min((width - gutter * 2) / camera.w, (height - gutterY * 2) / camera.h);
    const left = camera.x + camera.w / 2 - width / 2 / scale;
    const top = camera.y + camera.h / 2 - height / 2 / scale;
    figure.setAttribute('viewBox', [left, top, width / scale, height / scale].join(' '));
    leaders.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    guides.style.opacity = 0.45 + 0.55 * camera.out;
    drawFrame(width, height);

    tags.forEach((tag) => {
      const [x, y] = geometry.marks[tag.id].anchor;
      tag.x = (x - left) * scale;
      tag.wanted = (y - top) * scale;
      tag.width = tag.el.offsetWidth;
      tag.height = tag.el.offsetHeight;
      tag.side = geometry.marks[tag.id].side;
    });
    spread(tags.filter((tag) => tag.side < 0), height);
    spread(tags.filter((tag) => tag.side > 0), height);

    tags.forEach((tag) => {
      const farX = tag.side < 0 ? CONFIG.edge : width - CONFIG.edge - tag.width;
      const besideX = tag.side < 0 ? tag.x - CONFIG.leader - tag.width : tag.x + CONFIG.leader;
      const nearX = clamp(besideX, CONFIG.edge, width - CONFIG.edge - tag.width);
      const nearY = clamp(tag.wanted - tag.height / 2, CONFIG.edge, height - CONFIG.edge - tag.height);
      const tagX = farX + (nearX - farX) * tag.near;
      const tagY = tag.top + (nearY - tag.top) * tag.near;
      const startX = tag.side < 0 ? tagX + tag.width : tagX;

      tag.el.style.transform = 'translate(' + tagX + 'px, ' + tagY + 'px)';
      tag.el.style.opacity = tag.shown;
      tag.el.style.visibility = tag.shown < 0.05 ? 'hidden' : 'visible';
      tag.mark.style.opacity = tag.shown;
      tag.leader.style.opacity = tag.shown;
      tag.leader.setAttribute('d', 'M' + startX + ' ' + (tagY + tag.height / 2) + ' L' + tag.x + ' ' + tag.wanted);
    });
  }

  function moveCamera(settings) {
    const goal = measureFigure(target);
    const [x, y, w, h] = active ? goal.marks[active].box : goal.overview;
    gsap.to(camera, { ...settings, x, y, w, h, out: active ? 0 : 1, overwrite: true, onUpdate: render, onComplete: render });
  }

  function setShape(values, isInstant) {
    const next = getShape(values);
    if (Object.keys(next).every((key) => next[key] === target[key])) return;
    target = next;
    const duration = isInstant || prefersReducedMotion() ? 0 : CONFIG.shapeDuration;
    const settings = { duration, ease: CONFIG.shapeEase };
    const redraw = () => {
      geometry = drawFigure(figure, shape);
      render();
    };
    gsap.to(shape, { ...settings, ...target, overwrite: true, onUpdate: redraw, onComplete: redraw });
    moveCamera(settings);
  }

  function focus(id, isInstant) {
    active = id;
    const duration = isInstant || prefersReducedMotion() ? 0 : CONFIG.duration;
    const settings = { duration, ease: CONFIG.ease, overwrite: 'auto' };

    tags.forEach((tag) => {
      const isActive = tag.id === active;
      tag.el.classList.toggle('is-active', isActive);
      tag.mark.classList.toggle('is-active', isActive);
      gsap.to(tag, { ...settings, near: isActive ? 1 : 0, shown: !active || isActive ? 1 : 0 });
    });
    moveCamera(settings);
  }

  function setValue(id, text) {
    const tag = tags.find((item) => item.id === id);
    tag.el.querySelector('.measure__tag-value').textContent = text;
    tag.el.classList.toggle('has-value', Boolean(text));
    tag.mark.classList.toggle('has-value', Boolean(text));
    render();
  }

  host.addEventListener('click', (e) => {
    const tag = e.target.closest('.measure__tag');
    if (tag) onPick(tag.dataset.tag);
  });

  const observer = new ResizeObserver(render);
  observer.observe(host);

  function destroy() {
    observer.disconnect();
    gsap.killTweensOf([camera, shape].concat(tags));
  }

  return { focus, setShape, setValue, destroy };
}
