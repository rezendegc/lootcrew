// Sound: CC0 files from js/soundManifest.js, synthesized fallback for anything missing.
let ctx = null, master = null, SOUNDS = {};
const buffers = new Map();
const listener = { x: 0, z: 0 };
let loops = {};

export async function initAudio() {
  try { SOUNDS = (await import('./soundManifest.js')).SOUNDS || {}; } catch (e) { SOUNDS = {}; }
}
function ensure() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.7 * vol * vol; master.connect(ctx.destination);
    for (const [k, v] of Object.entries(SOUNDS)) {
      const list = Array.isArray(v) ? v : [v];
      buffers.set(k, list.map(() => null));
      list.forEach((url, i) => fetch(url).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(buf => { buffers.get(k)[i] = buf; }).catch(() => { }));
    }
  } catch (e) { return false; }
  return true;
}
let vol = Math.max(0, Math.min(1, +(localStorage.getItem('lootcrew_vol') ?? 0.8)));
export function getVolume() { return vol; }
export function setVolume(v) { vol = Math.max(0, Math.min(1, +v)); localStorage.setItem('lootcrew_vol', vol); if (master) master.gain.setTargetAtTime(0.7 * vol * vol, ctx.currentTime, 0.02); }
export function unlockAudio() { if (ensure() && ctx.state === 'suspended') ctx.resume(); }
export function setListener(x, z) { listener.x = x; listener.z = z; }

// sfx(name, {x,z, vol, range})
export function sfx(name, o = {}) {
  if (!ensure()) return;
  let vol = o.vol ?? 1;
  if (o.x !== undefined) {
    const d = Math.hypot(o.x - listener.x, o.z - listener.z), r = o.range ?? 25;
    if (d > r) return;
    vol *= Math.pow(1 - d / r, 1.6);
  }
  if (vol < 0.02) return;
  const list = buffers.get(name);
  const ready = list && list.filter(Boolean);
  if (ready && ready.length) {
    const src = ctx.createBufferSource(); src.buffer = ready[Math.floor(Math.random() * ready.length)];
    src.playbackRate.value = o.rate ?? (0.94 + Math.random() * 0.12);
    const g = ctx.createGain(); g.gain.value = vol; src.connect(g); g.connect(master); src.start();
    return;
  }
  synth(name, vol);
}

// ---------- synth fallbacks ----------
function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(type, f0, f1, dur, vol, delay = 0) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  env(g, t, 0.01, dur, vol); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  return o;
}
function noise(dur, vol, freq = 2000, q = 1, delay = 0, type = 'bandpass') {
  const t = ctx.currentTime + delay, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(); s.buffer = b; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); env(g, t, 0.005, dur, vol); s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
function synth(name, v) {
  switch (name) {
    case 'whistle': { const o = tone('sine', 1500, 2300, 0.18, 0.25 * v); tone('sine', 2300, 1700, 0.3, 0.25 * v, 0.2); break; }
    case 'alarm': for (let i = 0; i < 4; i++) tone('square', 880, 880, 0.18, 0.12 * v, i * 0.35); break;
    case 'siren': { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth';
      for (let i = 0; i < 6; i++) { o.frequency.setValueAtTime(600, t + i * 0.5); o.frequency.linearRampToValueAtTime(1100, t + i * 0.5 + 0.25); o.frequency.linearRampToValueAtTime(600, t + i * 0.5 + 0.5); }
      g.gain.setValueAtTime(0.06 * v, t); g.gain.linearRampToValueAtTime(0, t + 3); o.connect(g); g.connect(master); o.start(t); o.stop(t + 3); break; }
    case 'guard_huh': tone('triangle', 220, 330, 0.25, 0.25 * v); break;
    case 'guard_alert': tone('sawtooth', 300, 600, 0.15, 0.2 * v); tone('sawtooth', 600, 600, 0.25, 0.2 * v, 0.15); break;
    case 'camera_spot': tone('square', 1200, 1200, 0.08, 0.1 * v); tone('square', 1200, 1200, 0.08, 0.1 * v, 0.12); break;
    case 'laser_trip': case 'zap': tone('sawtooth', 1800, 200, 0.25, 0.15 * v); noise(0.2, 0.15 * v, 4000, 2); break;
    case 'jump': noise(0.08, 0.15 * v, 600, 1); break;
    case 'land': noise(0.1, 0.25 * v, 300, 1); break;
    case 'footstep': noise(0.06, 0.08 * v, 900, 1.5); break;
    case 'footstep_run': noise(0.07, 0.16 * v, 700, 1.5); break;
    case 'keypad_beep': tone('square', 1400, 1400, 0.07, 0.08 * v); break;
    case 'keypad_ok': case 'success': tone('triangle', 660, 660, 0.1, 0.2 * v); tone('triangle', 990, 990, 0.2, 0.2 * v, 0.1); break;
    case 'keypad_err': case 'fail': tone('square', 220, 160, 0.3, 0.15 * v); break;
    case 'dial_tick': noise(0.02, 0.12 * v, 5000, 4); break;
    case 'dial_click': noise(0.04, 0.35 * v, 2500, 6); tone('square', 900, 900, 0.03, 0.1 * v); break;
    case 'drill': noise(0.5, 0.1 * v, 1800, 8); tone('sawtooth', 140, 150, 0.5, 0.05 * v); break;
    case 'drill_jam': tone('sawtooth', 200, 60, 0.4, 0.2 * v); break;
    case 'ui_click': tone('sine', 900, 700, 0.05, 0.1 * v); break;
    case 'phone_ring': for (let i = 0; i < 6; i++) tone('sine', i % 2 ? 480 : 440, i % 2 ? 480 : 440, 0.12, 0.12 * v, i * 0.13); break;
    case 'car_pass': noise(1.6, 0.12 * v, 400, 0.6, 0, 'lowpass'); break;
    case 'flicker': noise(0.15, 0.2 * v, 3000, 3); noise(0.1, 0.2 * v, 3000, 3, 0.2); break;
    case 'slap': noise(0.06, 0.6 * v, 2500, 1); break;
    case 'cuff': tone('square', 2000, 1800, 0.04, 0.12 * v); tone('square', 2400, 2000, 0.04, 0.12 * v, 0.08); break;
    case 'cash': case 'deposit': tone('triangle', 1320, 1320, 0.08, 0.15 * v); tone('triangle', 1760, 1760, 0.15, 0.15 * v, 0.08); break;
    case 'grab': tone('sine', 500, 800, 0.08, 0.15 * v); break;
    default: tone('sine', 600, 500, 0.06, 0.08 * v);
  }
}

// Simple generative music bed: stealth = soft pulse, chase = fast bass.
let musicTimer = null, musicMode = null;
export function music(mode) {
  if (!ensure() || mode === musicMode) return;
  musicMode = mode; clearInterval(musicTimer); musicTimer = null;
  if (!mode) return;
  let step = 0;
  const notes = mode === 'chase' ? [55, 55, 65.4, 55, 73.4, 55, 65.4, 49] : [55, 0, 0, 0, 61.7, 0, 0, 0, 49, 0, 0, 0, 58.3, 0, 0, 0];
  const dt = mode === 'chase' ? 140 : 260;
  musicTimer = setInterval(() => {
    const f = notes[step++ % notes.length]; if (!f) return;
    tone(mode === 'chase' ? 'sawtooth' : 'triangle', f, f, mode === 'chase' ? 0.12 : 0.5, mode === 'chase' ? 0.05 : 0.06);
    if (mode === 'stealth' && step % 8 === 1) tone('sine', f * 4, f * 4, 1.2, 0.015);
  }, dt);
}
