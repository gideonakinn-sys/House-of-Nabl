import gsap from 'gsap';
import { fetchProducts, getAudioSrc } from './utils/data.js';
import { isSoundOn } from './utils/haptics.js';

const CONFIG = {
  startVolume: 0.03,
  volume: 0.22,
  rise: 14,
  fadeOut: 0.6,
};

const START_EVENTS = ['pointerdown', 'keydown', 'touchend'];

let audio = null;
let level = CONFIG.volume;
let rise = CONFIG.rise;
let hasStarted = false;
let isBroken = false;

function fadeTo(volume, duration, onComplete) {
  gsap.killTweensOf(audio);
  gsap.to(audio, { volume, duration, ease: 'sine.inOut', overwrite: 'auto', onComplete });
}

function onPlaying() {
  START_EVENTS.forEach((type) => window.removeEventListener(type, play, true));
  fadeTo(level, hasStarted ? 1.2 : rise);
  hasStarted = true;
}

function play() {
  if (!audio || isBroken || !isSoundOn() || document.hidden) return;
  const attempt = audio.play();
  if (!attempt) {
    onPlaying();
    return;
  }
  attempt.then(onPlaying).catch(() => {});
}

function pause() {
  if (!audio || audio.paused) return;
  fadeTo(0, CONFIG.fadeOut, () => audio.pause());
}

function sync() {
  if (isSoundOn() && !document.hidden) {
    play();
  } else {
    pause();
  }
}

export async function initMusic() {
  const data = await fetchProducts();
  if (!data || !data.music || !data.music.track) return;

  level = Math.min(Math.max(Number(data.music.volume) || CONFIG.volume, 0), 1);
  rise = Number(data.music.rise) || CONFIG.rise;

  audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = Math.min(CONFIG.startVolume, level);
  audio.src = getAudioSrc(data.music.track);
  audio.addEventListener('error', () => {
    isBroken = true;
  });

  START_EVENTS.forEach((type) => window.addEventListener(type, play, true));
  play();
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('nabl-sound', sync);
}
