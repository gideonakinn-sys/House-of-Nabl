const CONFIG = {
  storageKey: 'nabl-sound',
  volume: 0.16,
};

const PATTERNS = {
  light: 10,
  swipe: 8,
  success: [14, 70, 22],
};

const TAP_TARGETS = 'button, a, .look__img, .hero__focus-gallery-img';

const SOUND_LABELS = {
  on: 'Mute sound',
  off: 'Turn on sound',
};

let audio = null;
let soundOn = true;
let noise = null;

function getAudio() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audio) audio = new AudioCtor();
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

function playNote(ctx, freq, start, length, level, type) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(level, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}

function getNoise(ctx) {
  if (noise) return noise;
  const length = Math.floor(ctx.sampleRate * 0.4);
  noise = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

function playSwipe(ctx, start) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = getNoise(ctx);
  filter.type = 'bandpass';
  filter.Q.value = 1.1;
  filter.frequency.setValueAtTime(700, start);
  filter.frequency.exponentialRampToValueAtTime(2600, start + 0.2);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(CONFIG.volume * 1.1, start + 0.07);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(start);
  source.stop(start + 0.3);
}

function playSound(kind) {
  if (!soundOn) return;
  const ctx = getAudio();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (kind === 'swipe') {
    playSwipe(ctx, now);
    return;
  }
  if (kind === 'success') {
    playNote(ctx, 660, now, 0.16, CONFIG.volume, 'sine');
    playNote(ctx, 990, now + 0.11, 0.26, CONFIG.volume, 'sine');
    return;
  }
  playNote(ctx, 1500, now, 0.045, CONFIG.volume * 0.7, 'triangle');
  playNote(ctx, 420, now, 0.03, CONFIG.volume * 0.5, 'sine');
}

function tickSwitch() {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.style.display = 'none';
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  label.remove();
}

function vibrate(kind) {
  if (navigator.vibrate) {
    navigator.vibrate(PATTERNS[kind] || PATTERNS.light);
    return;
  }
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  tickSwitch();
  if (kind === 'success') setTimeout(tickSwitch, 110);
}

export function haptic(kind) {
  playSound(kind);
  vibrate(kind);
}

function updateSoundBtn(btn) {
  btn.setAttribute('aria-pressed', String(soundOn));
  btn.setAttribute('aria-label', soundOn ? SOUND_LABELS.on : SOUND_LABELS.off);
  btn.dataset.sound = soundOn ? 'on' : 'off';
}

export function isSoundOn() {
  return soundOn;
}

export function initHaptics() {
  soundOn = localStorage.getItem(CONFIG.storageKey) !== 'off';

  const btn = document.querySelector('.header__sound');
  if (btn) {
    updateSoundBtn(btn);
    btn.addEventListener('click', () => {
      soundOn = !soundOn;
      localStorage.setItem(CONFIG.storageKey, soundOn ? 'on' : 'off');
      updateSoundBtn(btn);
      window.dispatchEvent(new Event('nabl-sound'));
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const target = e.target.closest(TAP_TARGETS);
    if (!target || target.disabled || target.hasAttribute('data-haptic-own')) return;
    haptic('light');
  }, true);
}
