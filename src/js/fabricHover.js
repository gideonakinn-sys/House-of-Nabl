import gsap from 'gsap';
import { prefersReducedMotion } from './utils/dom.js';

const CONFIG = {
  maxDpr: 2,
  easeStrength: 0.09,
  easePointer: 0.14,
  easeEnergy: 0.06,
  energyGain: 9,
  restEnergy: 0.5,
};

const VERTEX = [
  'attribute vec2 aPos;',
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = aPos * 0.5 + 0.5;',
  '  gl_Position = vec4(aPos, 0.0, 1.0);',
  '}',
].join('\n');

const FRAGMENT = [
  'precision mediump float;',
  'varying vec2 vUv;',
  'uniform sampler2D uTex;',
  'uniform vec2 uPointer;',
  'uniform float uTime;',
  'uniform float uStrength;',
  'uniform float uEnergy;',
  'uniform float uAspect;',
  'void main() {',
  '  vec2 d = vUv - uPointer;',
  '  d.x *= uAspect;',
  '  float dist = length(d);',
  '  vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);',
  '  dir.x /= uAspect;',
  '  float reach = exp(-dist * 3.6);',
  '  float press = exp(-dist * dist * 26.0);',
  '  float phase = dist * 30.0 - uTime * 3.4;',
  '  float fold = sin(phase) * reach * uEnergy;',
  '  float drift = sin(vUv.x * 9.0 + uTime * 1.3 + vUv.y * 3.0) * reach * 0.35;',
  '  vec2 uv = vUv + dir * (fold * 0.017 + press * 0.028) * uStrength;',
  '  uv.x += drift * 0.004 * uStrength;',
  '  vec4 color = texture2D(uTex, uv);',
  '  float light = cos(phase) * reach * uEnergy * 0.15 - press * 0.06 + drift * 0.03;',
  '  color.rgb += light * uStrength;',
  '  gl_FragColor = color;',
  '}',
].join('\n');

const textures = new Map();
const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

let canvas = null;
let gl = null;
let uniforms = null;
let activeImg = null;
let strength = 0;
let targetStrength = 0;
let energy = 0;
let isTicking = false;
let isBroken = false;

function canHover() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function setup() {
  canvas = document.createElement('canvas');
  canvas.className = 'look__fabric';
  canvas.setAttribute('aria-hidden', 'true');
  gl = canvas.getContext('webgl', { premultipliedAlpha: false, antialias: false });
  if (!gl) {
    isBroken = true;
    return;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    isBroken = true;
    return;
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  uniforms = {
    pointer: gl.getUniformLocation(program, 'uPointer'),
    time: gl.getUniformLocation(program, 'uTime'),
    strength: gl.getUniformLocation(program, 'uStrength'),
    energy: gl.getUniformLocation(program, 'uEnergy'),
    aspect: gl.getUniformLocation(program, 'uAspect'),
  };

  canvas.addEventListener('webglcontextlost', () => {
    isBroken = true;
    release();
  });
}

function getTexture(img) {
  if (textures.has(img)) return textures.get(img);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  textures.set(img, texture);
  return texture;
}

function release() {
  if (isTicking) {
    gsap.ticker.remove(render);
    isTicking = false;
  }
  if (canvas && canvas.parentNode) canvas.remove();
  activeImg = null;
  strength = 0;
  targetStrength = 0;
  energy = 0;
}

function render(time) {
  strength += (targetStrength - strength) * CONFIG.easeStrength;
  if (targetStrength === 0 && strength < 0.004) {
    release();
    return;
  }

  const dx = pointer.tx - pointer.x;
  const dy = pointer.ty - pointer.y;
  pointer.x += dx * CONFIG.easePointer;
  pointer.y += dy * CONFIG.easePointer;
  const speed = Math.min(Math.sqrt(dx * dx + dy * dy) * CONFIG.energyGain, 1);
  energy += (Math.max(speed, CONFIG.restEnergy) - energy) * CONFIG.easeEnergy;

  gl.uniform2f(uniforms.pointer, pointer.x, 1 - pointer.y);
  gl.uniform1f(uniforms.time, time);
  gl.uniform1f(uniforms.strength, strength);
  gl.uniform1f(uniforms.energy, energy);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

function setPointer(e, snap) {
  const rect = activeImg.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  pointer.tx = (e.clientX - rect.left) / rect.width;
  pointer.ty = (e.clientY - rect.top) / rect.height;
  if (!snap) return;
  pointer.x = pointer.tx;
  pointer.y = pointer.ty;
}

function activate(img, e) {
  if (isBroken || !img.complete || !img.naturalWidth) return;
  if (!canvas) setup();
  if (isBroken) return;

  const frame = img.closest('.look__frame');
  const rect = img.getBoundingClientRect();
  if (!frame || !rect.width || !rect.height) return;

  const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDpr);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.bindTexture(gl.TEXTURE_2D, getTexture(img));
  gl.uniform1f(uniforms.aspect, rect.width / rect.height);

  const isNew = activeImg !== img;
  activeImg = img;
  if (isNew) strength = 0;
  targetStrength = 1;
  setPointer(e, isNew);
  frame.appendChild(canvas);

  if (!isTicking) {
    gsap.ticker.add(render);
    isTicking = true;
  }
}

export function initFabricHover() {
  const track = document.querySelector('.collection__looks, .pieces__grid');
  if (!track || prefersReducedMotion()) return;

  track.addEventListener('pointerover', (e) => {
    if (!canHover() || document.body.classList.contains('focus-active')) return;
    const img = e.target.closest('.look__img');
    if (img) activate(img, e);
  });

  track.addEventListener('pointermove', (e) => {
    if (activeImg && e.target === activeImg) setPointer(e, false);
  });

  track.addEventListener('pointerout', (e) => {
    if (activeImg && e.target === activeImg) targetStrength = 0;
  });

  track.addEventListener('pointerdown', release);
  track.addEventListener('scroll', () => {
    if (activeImg) targetStrength = 0;
  }, { passive: true });
  window.addEventListener('resize', release);
}
