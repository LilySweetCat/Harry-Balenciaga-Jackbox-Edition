const SFX_EXTS = ['.webm', '.mp3', '.ogg', '.wav', '.m4a'];
const sfxCache = new Map(); // Audio | 'synth' | false
const sfxTried = new Set();
let lastTimerLow = 0;
let audioCtx = null;

function sfxUrl(name, ext) {
  return `/assets/SFX/${encodeURIComponent(name)}${ext}`;
}

function getAudioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(
  ctx,
  {
    type = 'sine',
    freq = 440,
    freqEnd,
    t0,
    dur = 0.12,
    gain = 0.18,
    delay = 0,
  },
) {
  const start = t0 + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (freqEnd != null) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freqEnd),
      start + dur,
    );
  }
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

function noiseBurst(ctx, { t0, dur = 0.18, gain = 0.12, highpass = 800 }) {
  const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = highpass;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain), t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

function playSynthSfx(name, volume = 0.5) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const v = Math.max(0.05, Math.min(1, volume));

  switch (name) {
    case 'join':
      tone(ctx, {
        type: 'sine',
        freq: 520,
        freqEnd: 780,
        t0,
        dur: 0.11,
        gain: 0.16 * v,
      });
      tone(ctx, {
        type: 'triangle',
        freq: 780,
        freqEnd: 980,
        t0,
        dur: 0.09,
        gain: 0.1 * v,
        delay: 0.06,
      });
      break;
    case 'start':
      tone(ctx, { type: 'square', freq: 330, t0, dur: 0.12, gain: 0.1 * v });
      tone(ctx, {
        type: 'square',
        freq: 415,
        t0,
        dur: 0.12,
        gain: 0.1 * v,
        delay: 0.1,
      });
      tone(ctx, {
        type: 'square',
        freq: 523,
        t0,
        dur: 0.18,
        gain: 0.12 * v,
        delay: 0.2,
      });
      break;
    case 'submit':
      tone(ctx, {
        type: 'triangle',
        freq: 880,
        freqEnd: 1320,
        t0,
        dur: 0.07,
        gain: 0.12 * v,
      });
      break;
    case 'timerLow':
      tone(ctx, { type: 'sine', freq: 640, t0, dur: 0.08, gain: 0.14 * v });
      tone(ctx, {
        type: 'sine',
        freq: 480,
        t0,
        dur: 0.1,
        gain: 0.1 * v,
        delay: 0.09,
      });
      break;
    case 'reveal':
      noiseBurst(ctx, { t0, dur: 0.22, gain: 0.14 * v, highpass: 600 });
      tone(ctx, {
        type: 'sawtooth',
        freq: 220,
        freqEnd: 110,
        t0,
        dur: 0.28,
        gain: 0.08 * v,
      });
      break;
    case 'favourite':
      tone(ctx, { type: 'sine', freq: 880, t0, dur: 0.07, gain: 0.12 * v });
      tone(ctx, {
        type: 'sine',
        freq: 1320,
        t0,
        dur: 0.1,
        gain: 0.1 * v,
        delay: 0.05,
      });
      tone(ctx, {
        type: 'triangle',
        freq: 1760,
        t0,
        dur: 0.12,
        gain: 0.08 * v,
        delay: 0.1,
      });
      break;
    case 'winner':
      tone(ctx, { type: 'triangle', freq: 523, t0, dur: 0.14, gain: 0.14 * v });
      tone(ctx, {
        type: 'triangle',
        freq: 659,
        t0,
        dur: 0.14,
        gain: 0.14 * v,
        delay: 0.12,
      });
      tone(ctx, {
        type: 'triangle',
        freq: 784,
        t0,
        dur: 0.22,
        gain: 0.16 * v,
        delay: 0.24,
      });
      break;
    case 'advance':
      tone(ctx, {
        type: 'sine',
        freq: 392,
        freqEnd: 523,
        t0,
        dur: 0.1,
        gain: 0.13 * v,
      });
      break;
    default:
      tone(ctx, { type: 'sine', freq: 440, t0, dur: 0.08, gain: 0.1 * v });
      break;
  }
}

function playSfx(name, { volume = 0.5 } = {}) {
  if (!name) return;
  const cached = sfxCache.get(name);
  if (cached === false) return;
  if (cached === 'synth') {
    playSynthSfx(name, volume);
    return;
  }
  if (cached) {
    try {
      cached.currentTime = 0;
      cached.volume = volume;
      cached.play().catch(() => playSynthSfx(name, volume));
    } catch {
      playSynthSfx(name, volume);
    }
    return;
  }
  if (sfxTried.has(name)) {
    playSynthSfx(name, volume);
    return;
  }
  sfxTried.add(name);

  const tryExt = (i) => {
    if (i >= SFX_EXTS.length) {
      sfxCache.set(name, 'synth');
      playSynthSfx(name, volume);
      return;
    }
    const audio = new Audio(sfxUrl(name, SFX_EXTS[i]));
    audio.volume = volume;
    audio.addEventListener(
      'canplaythrough',
      () => {
        sfxCache.set(name, audio);
        audio.play().catch(() => {
          sfxCache.set(name, 'synth');
          playSynthSfx(name, volume);
        });
      },
      { once: true },
    );
    audio.addEventListener('error', () => tryExt(i + 1), { once: true });
    audio.load();
  };
  tryExt(0);
}

function sfxTimerLow(timeLeft) {
  if (typeof timeLeft !== 'number' || timeLeft > 5 || timeLeft < 0) return;
  const now = Date.now();
  if (now - lastTimerLow < 900) return;
  lastTimerLow = now;
  playSfx('timerLow', { volume: 0.4 });
}

// Unlock AudioContext after first gesture (autoplay policies)
['pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
  window.addEventListener(evt, () => getAudioCtx(), {
    once: true,
    passive: true,
  });
});

export { playSfx, sfxTimerLow };
