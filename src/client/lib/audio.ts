import { saverLevel } from './motion';
import { getPrefs } from './prefs';

/**
 * Procedural audio. Every effect and the ambient score are synthesised with the Web Audio API,
 * so the game ships no audio files and works offline. Effects run through a small mixing chain:
 * dry + convolution reverb (a generated hall) into a compressor.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let sfxBus: GainNode | null = null;
let reverbSend: GainNode | null = null;
let musicGain: GainNode | null = null;
let musicNodes: { osc: OscillatorNode[]; lfo: OscillatorNode; filter: BiquadFilterNode } | null = null;
let pulseTimer: ReturnType<typeof setTimeout> | null = null;
type Mood = 'menu' | 'night' | 'day' | 'tense';
let musicMood: Mood | null = null;

function impulse(c: AudioContext, seconds: number, decay: number) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

/* The audio engine sleeps when nothing is playing: a running AudioContext keeps the phone's audio hardware
 * and a realtime thread busy (battery, heat) even in silence. It also stops at once when the game goes to
 * the background, and wakes with the next sound. */
let lastSound = 0;
let napping = false;
const touchSound = () => { lastSound = Date.now(); if (napping && ctx) { napping = false; ctx.resume().catch(() => {}); } };
function nap() {
  if (!ctx || ctx.state !== 'running') return;
  napping = true;
  ctx.suspend().catch(() => {});
}
if (typeof window !== 'undefined') {
  setInterval(() => { if (ctx && !musicNodes && !voiceSrc && Date.now() - lastSound > 6000) nap(); }, 3000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') nap();
    else if (musicNodes) touchSound();
  });
}

function ensure() {
  if (ctx) { if (napping && document.visibilityState !== 'hidden') touchSound(); return ctx; }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  // mix: effects → low cut (no mud) → a touch of air (clarity) → glue compressor → brickwall limiter
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.knee.value = 10;
  comp.ratio.value = 3;
  comp.attack.value = 0.004;
  comp.release.value = 0.16;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -2;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.06;
  master = ctx.createGain();
  master.gain.value = getPrefs().volume;
  comp.connect(limiter).connect(master).connect(ctx.destination);
  const lowcut = ctx.createBiquadFilter();
  lowcut.type = 'highpass';
  lowcut.frequency.value = 45;
  const air = ctx.createBiquadFilter();
  air.type = 'highshelf';
  air.frequency.value = 6500;
  air.gain.value = 3;
  const presence = ctx.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 2600;
  presence.Q.value = 0.8;
  presence.gain.value = 2;
  const mudcut = ctx.createBiquadFilter();
  mudcut.type = 'peaking';
  mudcut.frequency.value = 320;
  mudcut.Q.value = 1;
  mudcut.gain.value = -3;
  sfxBus = ctx.createGain();
  sfxBus.gain.value = 1.15;
  sfxBus.connect(lowcut).connect(mudcut).connect(presence).connect(air).connect(comp);
  // the hall only gets the mids: a clean tail that never washes the hit out
  const verb = ctx.createConvolver();
  verb.buffer = impulse(ctx, 2.4, 3);
  const vHi = ctx.createBiquadFilter();
  vHi.type = 'highpass';
  vHi.frequency.value = 350;
  const vLo = ctx.createBiquadFilter();
  vLo.type = 'lowpass';
  vLo.frequency.value = 5200;
  reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.24;
  reverbSend.connect(vHi).connect(vLo).connect(verb).connect(comp);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0;
  musicGain.connect(comp);
  return ctx;
}

export function unlockAudio() {
  lastSound = Date.now();
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  syncMusic();
}

export function setVolume(v: number) {
  if (master) master.gain.value = v;
}

const on = () => !!ensure() && getPrefs().sfx;
const now = () => ctx!.currentTime;

/** Route a node to the dry bus and (optionally) the reverb. */
function out(node: AudioNode, wet = 0.25, pan = 0) {
  touchSound();
  if (pan && typeof ctx!.createStereoPanner === "function") {
    const p = ctx!.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    node = node.connect(p);
  }
  node.connect(sfxBus!);
  if (wet > 0) {
    const g = ctx!.createGain();
    g.gain.value = wet;
    node.connect(g).connect(reverbSend!);
  }
}

interface ToneOpts { type?: OscillatorType; gain?: number; when?: number; slide?: number; attack?: number; wet?: number; detune?: number; filter?: number; pan?: number }
function tone(freq: number, dur: number, o: ToneOpts = {}) {
  if (!on()) return;
  const c = ctx!;
  const t0 = now() + (o.when ?? 0);
  const osc = c.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (o.detune) osc.detune.value = o.detune;
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t0 + dur);
  const g = c.createGain();
  const peak = o.gain ?? 0.2;
  const atk = o.attack ?? 0.008;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let last: AudioNode = osc.connect(g);
  if (o.filter) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.filter;
    last = g.connect(f);
  }
  out(last, o.wet ?? 0.25, o.pan);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

interface NoiseOpts { gain?: number; when?: number; type?: BiquadFilterType; freq?: number; endFreq?: number; q?: number; attack?: number; wet?: number; pan?: number }
function noise(dur: number, o: NoiseOpts = {}) {
  if (!on()) return;
  const c = ctx!;
  const t0 = now() + (o.when ?? 0);
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = o.type ?? 'lowpass';
  f.frequency.setValueAtTime(o.freq ?? 1200, t0);
  if (o.endFreq) f.frequency.exponentialRampToValueAtTime(o.endFreq, t0 + dur);
  f.Q.value = o.q ?? 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(o.gain ?? 0.2, t0 + (o.attack ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  out(src.connect(f).connect(g), o.wet ?? 0.2, o.pan);
  src.start(t0);
}

/** Distorted low hit: kicks, body falls, explosions. */
function thump(freq: number, dur: number, gain = 0.5, when = 0, drive = 4) {
  if (!on()) return;
  const c = ctx!;
  const t0 = now() + when;
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(freq * 2.5, t0);
  osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.06);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * 0.5), t0 + dur);
  const shaper = c.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = (i / 1023) * 2 - 1;
    curve[i] = Math.tanh(x * drive);
  }
  shaper.curve = curve;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  out(osc.connect(shaper).connect(g), 0.3);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Tubular bell: inharmonic partials with long decay. */
function bell(freq: number, when = 0, gain = 0.12, dur = 4) {
  [1, 2.76, 5.4, 8.93].forEach((m, i) => tone(freq * m, dur / (1 + i * 0.6), { gain: gain / (1 + i * 1.4), when, wet: 0.6 }));
}

/** Brass-like stab: detuned saws through a swelling low-pass. */
function brass(freqs: number[], when: number, dur: number, gain = 0.09, cutoff = 1400) {
  if (!on()) return;
  const c = ctx!;
  const t0 = now() + when;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(200, t0);
  f.frequency.exponentialRampToValueAtTime(cutoff, t0 + 0.12);
  f.frequency.exponentialRampToValueAtTime(300, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  f.connect(g);
  out(g, 0.45);
  freqs.forEach((fr) => [-9, 0, 9].forEach((det) => {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = fr;
    o.detune.value = det;
    o.connect(f);
    o.start(t0);
    o.stop(t0 + dur + 0.1);
  }));
}

/** Dark choir "aah": saw stack through two vowel formants. */
function choir(freqs: number[], when: number, dur: number, gain = 0.05) {
  if (!on()) return;
  const c = ctx!;
  const t0 = now() + when;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  out(g, 0.7);
  [700, 1150].forEach((fq) => {
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = fq;
    bp.Q.value = 6;
    bp.connect(g);
    freqs.forEach((fr) => [-12, 0, 11].forEach((det) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = fr;
      o.detune.value = det;
      const vib = c.createOscillator();
      vib.frequency.value = 5 + Math.random();
      const vg = c.createGain();
      vg.gain.value = 4;
      vib.connect(vg).connect(o.detune);
      o.connect(bp);
      o.start(t0); vib.start(t0);
      o.stop(t0 + dur + 0.1); vib.stop(t0 + dur + 0.1);
    }));
  });
}

/** A soft mallet pluck: the round, satisfying "tok" every UI sound is built from. */
function pluck(freq: number, when = 0, gain = 0.07, dur = 0.35, pan = 0) {
  tone(freq, dur, { type: 'sine', gain, when, attack: 0.002, wet: 0.12, pan });
  tone(freq * 2, dur * 0.35, { type: 'triangle', gain: gain * 0.35, when, attack: 0.001, wet: 0.08, pan });
  tone(freq * 3.01, dur * 0.12, { type: 'sine', gain: gain * 0.18, when, attack: 0.001, wet: 0, pan });
  noise(0.012, { gain: gain * 0.5, type: 'bandpass', freq: Math.min(9000, freq * 4), q: 1.5, when, wet: 0, pan });
}
/** A sparkle: a few tiny high glints spread across the stereo field. */
function glints(n: number, when = 0, base = 2600, gain = 0.018) {
  for (let i = 0; i < n; i++) tone(base * Math.pow(2, (i * 4) / 12), 0.35, { type: 'sine', gain, when: when + i * 0.045, wet: 0.6, pan: (i % 2 ? 0.5 : -0.5) * (i / n) });
}

function heartbeat(when: number, gain = 0.5) {
  thump(55, 0.18, gain, when, 2);
  thump(48, 0.22, gain * 0.7, when + 0.2, 2);
}

export const sfx = {
  click: () => { pluck(1480, 0, 0.055, 0.12); noise(0.008, { gain: 0.05, type: 'highpass', freq: 6000, wet: 0 }); },
  hover: () => tone(2800, 0.02, { type: 'sine', gain: 0.012, wet: 0 }),
  select: () => { pluck(784, 0, 0.07, 0.3, -0.15); pluck(1175, 0.055, 0.06, 0.35, 0.15); },
  error: () => { tone(233, 0.16, { type: 'triangle', gain: 0.12, slide: 180, attack: 0.002, wet: 0.1 }); tone(175, 0.24, { type: 'triangle', gain: 0.11, when: 0.11, slide: 130, attack: 0.002, wet: 0.15 }); noise(0.05, { gain: 0.05, type: 'lowpass', freq: 700, wet: 0 }); },
  notify: () => { pluck(1318.5, 0, 0.06, 0.5, -0.2); pluck(1975.5, 0.09, 0.05, 0.7, 0.2); glints(3, 0.12, 3136, 0.01); },
  glitch: () => { for (let i = 0; i < 5; i++) tone(200 + Math.random() * 2400, 0.03, { type: 'square', gain: 0.03, when: i * 0.035, wet: 0 }); },
  whoosh: () => { noise(0.4, { gain: 0.13, type: 'bandpass', freq: 400, endFreq: 3200, q: 1.4, attack: 0.18, wet: 0.25, pan: -0.3 }); noise(0.3, { gain: 0.06, type: 'bandpass', freq: 900, endFreq: 5000, q: 2, attack: 0.12, when: 0.08, wet: 0.2, pan: 0.3 }); },
  cardSpin: () => {
    for (let i = 0; i < 6; i++) noise(0.16, { gain: 0.09 * (1 - i / 7), type: 'bandpass', freq: 900 + i * 150, endFreq: 2400, q: 2, attack: 0.06, when: i * (0.13 + i * 0.045), wet: 0.15 });
  },
  reveal: () => {
    thump(70, 0.5, 0.4, 0, 2.5);
    noise(0.6, { gain: 0.05, type: 'highpass', freq: 5000, attack: 0.01, wet: 0.5 });
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => pluck(f, 0.03 + i * 0.05, 0.06, 1.1, (i - 1.5) * 0.25));
    glints(5, 0.25, 2093, 0.014);
  },
  night: () => { bell(196, 0, 0.14, 5); noise(3, { gain: 0.05, type: 'bandpass', freq: 400, endFreq: 200, q: 0.6, attack: 1, wet: 0.5 }); thump(40, 1.4, 0.35, 0.05, 1.5); },
  day: () => {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.9, { type: 'triangle', gain: 0.06, when: i * 0.1, wet: 0.5 }));
    for (let i = 0; i < 4; i++) tone(3200 + Math.random() * 800, 0.06, { gain: 0.02, when: 0.6 + i * 0.12, slide: 4200, wet: 0.4 }); // birds
  },
  /** Level up: a quick climb, then the pop and a shimmer. */
  levelUp: () => {
    noise(0.05, { gain: 0.3, type: 'bandpass', freq: 2400, q: 1.2, wet: 0.1 });
    thump(120, 0.3, 0.45, 0, 4);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => pluck(f, i * 0.06, 0.07, 0.5));
    tone(1046.5, 1.2, { type: 'triangle', gain: 0.06, when: 0.24, wet: 0.6 });
    tone(1568, 1.2, { type: 'sine', gain: 0.04, when: 0.28, wet: 0.7 });
    glints(6, 0.2);
  },
  /** Night Cipher's jumpscare: a roar that tears upward into a screech, with static stuttering over it. Synthesised here, nobody else's. */
  scream: () => {
    if (!on()) return;
    const c = ctx!;
    const t0 = now();
    const end = t0 + 1.35;
    // the throat: detuned saws, a fast wobble for the rasp, and a rattle on the volume
    const mix = c.createGain();
    mix.gain.value = 0.22;
    const oscs: OscillatorNode[] = [];
    const wob = c.createOscillator();
    wob.frequency.value = 33;
    const wobDepth = c.createGain();
    wobDepth.gain.value = 70;
    wob.connect(wobDepth);
    [0, -23, 17, 41].forEach((det) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.detune.value = det;
      o.frequency.setValueAtTime(160, t0);
      o.frequency.exponentialRampToValueAtTime(820, t0 + 0.11);
      o.frequency.exponentialRampToValueAtTime(1350, t0 + 0.55);
      o.frequency.exponentialRampToValueAtTime(980, t0 + 0.9);
      o.frequency.exponentialRampToValueAtTime(520, end);
      wobDepth.connect(o.frequency);
      o.connect(mix);
      oscs.push(o);
    });
    const rattle = c.createOscillator();
    rattle.frequency.value = 57;
    const rattleDepth = c.createGain();
    rattleDepth.gain.value = 0.12;
    rattle.connect(rattleDepth).connect(mix.gain);
    const shaper = c.createWaveShaper();
    const curve = new Float32Array(2048);
    for (let i = 0; i < 2048; i++) curve[i] = Math.tanh(((i / 2047) * 2 - 1) * 28);
    shaper.curve = curve;
    shaper.oversample = '4x';
    // two mouths: an open "aa" and a shrill edge
    const f1 = c.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(900, t0);
    f1.frequency.exponentialRampToValueAtTime(1700, t0 + 0.4);
    f1.Q.value = 1.4;
    const f2 = c.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(2600, t0);
    f2.frequency.exponentialRampToValueAtTime(3600, t0 + 0.5);
    f2.Q.value = 2.2;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(0.9, t0 + 0.02);
    env.gain.setValueAtTime(0.9, t0 + 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    mix.connect(shaper);
    shaper.connect(f1).connect(env);
    shaper.connect(f2).connect(env);
    out(env, 0.35);
    [...oscs, wob, rattle].forEach((o) => { o.start(t0); o.stop(end + 0.05); });
    // breath and grit behind the voice, the hit in the chest, and static that stutters
    noise(1.2, { gain: 0.32, type: 'bandpass', freq: 1800, endFreq: 4200, q: 0.9, attack: 0.01, wet: 0.3 });
    thump(55, 1, 0.85, 0, 10);
    noise(0.06, { gain: 0.5, type: 'highpass', freq: 2000, wet: 0.1 });
    for (let i = 0; i < 9; i++) noise(0.022 + Math.random() * 0.02, { gain: 0.28, type: 'highpass', freq: 2500 + Math.random() * 3000, when: 0.05 + i * 0.09 + Math.random() * 0.03, wet: 0, pan: Math.random() * 1.4 - 0.7 });
    tone(68, 1.5, { type: 'sawtooth', gain: 0.12, slide: 38, filter: 380, wet: 0.45, when: 0.1 });
  },
  stab: () => { noise(0.12, { gain: 0.25, type: 'highpass', freq: 2500, wet: 0.2 }); thump(90, 0.35, 0.5, 0.05, 6); tone(620, 1.1, { type: 'sawtooth', gain: 0.03, slide: 180, when: 0.08, filter: 1800, wet: 0.7 }); },
  gunshot: () => { noise(0.05, { gain: 0.6, type: 'lowpass', freq: 6000, wet: 0 }); thump(70, 0.5, 0.6, 0, 8); noise(1.6, { gain: 0.12, type: 'lowpass', freq: 1200, endFreq: 200, wet: 0.8, when: 0.03 }); },
  explosion: () => { thump(38, 1.6, 0.8, 0, 9); noise(2.2, { gain: 0.5, type: 'lowpass', freq: 3000, endFreq: 120, attack: 0.01, wet: 0.6 }); noise(0.5, { gain: 0.2, type: 'highpass', freq: 3000, wet: 0.3, when: 0.05 }); },
  heartbreak: () => { [988, 880, 740, 659, 587, 494].forEach((f, i) => tone(f, 0.7, { type: 'triangle', gain: 0.05, when: i * 0.22, wet: 0.7 })); tone(330, 1.8, { gain: 0.04, when: 1.2, slide: 160, wet: 0.8 }); },
  bread: () => { [784, 988, 1175].forEach((f, i) => tone(f, 0.5, { type: 'sine', gain: 0.05, when: i * 0.08, wet: 0.5 })); },
  death: () => { thump(55, 1.2, 0.6, 0, 5); noise(0.9, { gain: 0.12, type: 'lowpass', freq: 800, endFreq: 100, wet: 0.6 }); tone(220, 2, { type: 'sawtooth', gain: 0.03, slide: 55, filter: 700, wet: 0.8 }); },
  vote: () => { thump(120, 0.12, 0.35, 0, 3); noise(0.05, { gain: 0.15, type: 'bandpass', freq: 1800, wet: 0.1 }); },
  gavel: () => { thump(150, 0.18, 0.5, 0, 5); noise(0.08, { gain: 0.2, type: 'bandpass', freq: 1200, wet: 0.4 }); thump(150, 0.18, 0.45, 0.22, 5); noise(0.08, { gain: 0.18, type: 'bandpass', freq: 1200, wet: 0.4, when: 0.22 }); },
  tick: () => { tone(2200, 0.025, { type: 'sine', gain: 0.05, attack: 0.001, wet: 0 }); noise(0.006, { gain: 0.04, type: 'highpass', freq: 7000, wet: 0 }); },

  // ---- role actions
  angel: () => {
    choir([523.3, 659.3, 784, 1046.5], 0, 2.6, 0.035);
    [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, 1.4, { type: 'sine', gain: 0.025, when: 0.15 + i * 0.12, wet: 0.8 }));
    bell(1046.5, 0.05, 0.05, 3);
  },
  shield: () => { thump(110, 0.25, 0.5, 0, 6); [880, 1320, 1760].forEach((f, i) => tone(f, 1.2, { type: 'triangle', gain: 0.05 / (i + 1), wet: 0.6, detune: 8 })); },
  lock: () => { noise(0.03, { gain: 0.3, type: 'highpass', freq: 3500, wet: 0.1 }); tone(1900, 0.05, { type: 'square', gain: 0.05, wet: 0.1 }); noise(0.04, { gain: 0.25, type: 'bandpass', freq: 2200, when: 0.12, wet: 0.1 }); thump(180, 0.1, 0.3, 0.12, 4); },
  hack: () => { for (let i = 0; i < 14; i++) tone(300 + Math.random() * 3000, 0.035, { type: 'square', gain: 0.03, when: i * 0.045, wet: 0 }); noise(0.6, { gain: 0.06, type: 'bandpass', freq: 4000, q: 4, wet: 0.2 }); },
  dice: () => { for (let i = 0; i < 6; i++) { noise(0.04, { gain: 0.2, type: 'bandpass', freq: 1800 + i * 150, q: 3, when: i * (0.07 + i * 0.015), wet: 0.2 }); thump(240, 0.06, 0.15, i * (0.07 + i * 0.015), 3); } tone(1320, 0.4, { type: 'triangle', gain: 0.05, when: 0.75, wet: 0.5 }); },
  morph: () => { tone(220, 1.1, { type: 'sawtooth', gain: 0.05, slide: 880, filter: 1600, wet: 0.6 }); tone(330, 1.1, { type: 'sawtooth', gain: 0.04, slide: 110, filter: 1600, wet: 0.6 }); noise(1, { gain: 0.05, type: 'bandpass', freq: 600, endFreq: 3000, q: 2, wet: 0.5 }); },
  absorb: () => { tone(1200, 1.3, { type: 'sine', gain: 0.06, slide: 120, wet: 0.7 }); noise(1.2, { gain: 0.08, type: 'lowpass', freq: 3000, endFreq: 200, attack: 0.6, wet: 0.6 }); thump(60, 0.8, 0.4, 1.1, 3); },
  // ---- gacha
  /** Shooting star: a rising hiss and a trail of glitter. */
  wishMeteor: () => {
    noise(1.3, { gain: 0.09, type: 'bandpass', freq: 900, endFreq: 6000, q: 1.2, attack: 0.5, wet: 0.7 });
    for (let i = 0; i < 10; i++) tone(2400 + i * 260, 0.25, { type: 'sine', gain: 0.018, when: 0.5 + i * 0.07, wet: 0.9 });
  },
  /** Nine stars orbiting faster and faster. */
  wishOrbit: () => {
    tone(180, 1.8, { type: 'sawtooth', gain: 0.03, slide: 720, filter: 1400, wet: 0.6 });
    noise(1.8, { gain: 0.06, type: 'bandpass', freq: 500, endFreq: 4000, q: 2, attack: 1.2, wet: 0.6 });
    for (let i = 0; i < 9; i++) tone(880 * Math.pow(2, i / 12), 0.3, { type: 'triangle', gain: 0.025, when: 0.15 + i * 0.17, wet: 0.8 });
  },
  /** The stars collapse into one. */
  wishMerge: () => {
    thump(60, 1.2, 0.6, 0, 6);
    noise(1.4, { gain: 0.18, type: 'lowpass', freq: 5000, endFreq: 200, wet: 0.8 });
    [523.3, 783.99, 1046.5].forEach((f) => tone(f, 1.6, { type: 'sine', gain: 0.04, when: 0.05, wet: 0.9 }));
  },
  /** The star climbs one tier: a bright chime that gets higher each step. */
  wishStep: (step: number) => {
    const base = 659.3 * Math.pow(2, (step * 4) / 12);
    bell(base, 0, 0.06, 2.4);
    tone(base * 2, 0.6, { type: 'triangle', gain: 0.03, wet: 0.9 });
    noise(0.35, { gain: 0.06, type: 'highpass', freq: 5000, wet: 0.6 });
  },
  /** The rarity is named: grander the rarer it is. */
  wishFanfare: (tier: number) => {
    const chord = [523.3, 659.3, 783.99, 1046.5, 1318.5];
    choir(chord.slice(0, 3 + Math.min(2, tier)), 0, 2.2 + tier * 0.5, 0.03 + tier * 0.008);
    if (tier >= 3) brass([261.6, 329.6, 392, 523.3], 0.05, 1.6, 0.06);
    // mythical: one deep, warm bell under the choir (no high chimes: they were piercing)
    if (tier >= 4) { bell(196, 0.25, 0.05, 4); bell(392, 0.3, 0.025, 3.2); }
  },
  /** An item lands. */
  wishItem: (tier: number) => {
    thump(140, 0.2, 0.35, 0, 4);
    [784, 988, 1175, 1568].slice(0, 2 + Math.min(2, tier)).forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.04, when: 0.04 + i * 0.06, wet: 0.7 }));
  },
  coin: () => { tone(1975.5, 0.08, { type: 'square', gain: 0.035, filter: 6000, attack: 0.001, wet: 0.1 }); tone(2637, 0.45, { type: 'square', gain: 0.035, when: 0.075, filter: 6000, attack: 0.001, wet: 0.3 }); glints(2, 0.12, 4186, 0.01); },
  /** Glass shattering somewhere in the building: a crack, then shards tinkling down. */
  glass: () => {
    noise(0.08, { gain: 0.35, type: 'highpass', freq: 2500, wet: 0.2 });
    thump(180, 0.12, 0.25, 0, 3);
    noise(0.9, { gain: 0.09, type: 'bandpass', freq: 5200, endFreq: 3000, q: 1.5, wet: 0.7, when: 0.04 });
    for (let i = 0; i < 14; i++) tone(2600 + Math.random() * 4200, 0.12 + Math.random() * 0.25, { type: 'sine', gain: 0.025, when: 0.06 + Math.random() * 0.9, wet: 0.8 });
  },
  /** A lamp buzzing as its filament flickers. */
  buzz: () => { tone(120, 0.35, { type: 'sawtooth', gain: 0.025, filter: 900, wet: 0.2 }); noise(0.25, { gain: 0.03, type: 'bandpass', freq: 3000, q: 6, wet: 0.1 }); },
  /** CCTV alarm: a wailing two-tone siren. */
  siren: () => { for (let i = 0; i < 4; i++) { tone(880, 0.32, { type: 'square', gain: 0.03, when: i * 0.6, filter: 2400, wet: 0.4 }); tone(660, 0.32, { type: 'square', gain: 0.03, when: i * 0.6 + 0.3, filter: 2400, wet: 0.4 }); } },
  /** Lighthouse: a deep foghorn, then the lamp humming to life and a bright shimmer. */
  lighthouse: () => {
    tone(98, 2.2, { type: 'sawtooth', gain: 0.07, filter: 420, wet: 0.7 });
    tone(73.4, 2.2, { type: 'sawtooth', gain: 0.05, filter: 380, wet: 0.7, when: 0.05 });
    tone(220, 1.6, { type: 'sine', gain: 0.025, slide: 440, when: 1.4, wet: 0.5 });
    [1318.5, 1760, 2637].forEach((f, i) => bell(f, 1.9 + i * 0.14, 0.03, 2.6));
    noise(2.4, { gain: 0.04, type: 'lowpass', freq: 600, wet: 0.8 }); // the sea
  },
  oracle: () => { [880, 1108.7, 1318.5, 1760].forEach((f, i) => bell(f, i * 0.16, 0.035, 2.4)); },
  gunCock: () => { noise(0.05, { gain: 0.3, type: 'bandpass', freq: 2500, wet: 0.1 }); noise(0.05, { gain: 0.3, type: 'bandpass', freq: 1800, when: 0.18, wet: 0.1 }); thump(300, 0.06, 0.25, 0.18, 5); },
  knife: () => { noise(0.35, { gain: 0.2, type: 'highpass', freq: 5000, attack: 0.15, wet: 0.3 }); tone(4200, 0.3, { type: 'sine', gain: 0.02, slide: 6000, when: 0.1, wet: 0.5 }); },
  arrow: () => { noise(0.25, { gain: 0.15, type: 'bandpass', freq: 2500, endFreq: 800, q: 2, wet: 0.2 }); thump(200, 0.12, 0.35, 0.22, 4); [1318.5, 1568, 2093].forEach((f, i) => tone(f, 0.6, { type: 'triangle', gain: 0.04, when: 0.3 + i * 0.09, wet: 0.6 })); },
  /** A small win: a rising major arpeggio with a sparkle on top. */
  success: () => { [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => pluck(f, i * 0.06, 0.06, 0.6, (i - 2) * 0.2)); glints(4, 0.3, 2637, 0.014); },
  pop: () => { tone(380, 0.09, { type: 'sine', gain: 0.1, slide: 1300, attack: 0.001, wet: 0.05 }); noise(0.01, { gain: 0.06, type: 'bandpass', freq: 3000, wet: 0 }); },
  paper: () => { for (let i = 0; i < 3; i++) noise(0.07 + Math.random() * 0.05, { gain: 0.07, type: 'bandpass', freq: 2000 + Math.random() * 2500, q: 0.9, when: i * 0.055, wet: 0.1, pan: (Math.random() - 0.5) * 0.6 }); },
  pencil: () => noise(0.08, { gain: 0.02, type: 'bandpass', freq: 3800 + Math.random() * 1500, q: 2.5, attack: 0.01, wet: 0, pan: (Math.random() - 0.5) * 0.4 }),
  // Cold Case answers: each has its own shape so you know it without looking
  yes: () => { pluck(880, 0, 0.08, 0.5, -0.1); pluck(1318.5, 0.08, 0.08, 0.7, 0.1); glints(2, 0.16, 3520, 0.012); },
  no: () => { tone(196, 0.22, { type: 'triangle', gain: 0.14, attack: 0.002, wet: 0.1 }); tone(147, 0.3, { type: 'triangle', gain: 0.13, when: 0.12, attack: 0.002, wet: 0.15 }); },
  maybe: () => { tone(660, 0.45, { type: 'sine', gain: 0.07, slide: 740, attack: 0.005, wet: 0.3 }); tone(740, 0.4, { type: 'sine', gain: 0.05, when: 0.18, slide: 620, wet: 0.3 }); },
  unknown: () => { pluck(523.3, 0, 0.06, 0.25); pluck(494, 0.12, 0.05, 0.35); },
  // evidence
  unlock: () => { noise(0.02, { gain: 0.2, type: 'highpass', freq: 4000, wet: 0 }); thump(260, 0.06, 0.2, 0.01, 3); pluck(1046.5, 0.08, 0.06, 0.4); pluck(1568, 0.14, 0.06, 0.6); },
  shutter: () => { noise(0.025, { gain: 0.25, type: 'bandpass', freq: 3000, q: 2, wet: 0 }); noise(0.03, { gain: 0.2, type: 'bandpass', freq: 2200, q: 2, when: 0.07, wet: 0.05 }); thump(320, 0.05, 0.15, 0.07, 3); },
  flame: () => { noise(0.5, { gain: 0.1, type: 'lowpass', freq: 900, attack: 0.15, wet: 0.2 }); for (let i = 0; i < 5; i++) noise(0.012, { gain: 0.08, type: 'highpass', freq: 4000, when: 0.1 + Math.random() * 0.4, wet: 0, pan: Math.random() - 0.5 }); },
  hum: () => { tone(110, 0.6, { type: 'sawtooth', gain: 0.025, filter: 500, attack: 0.08, wet: 0.1 }); tone(1760, 0.5, { type: 'sine', gain: 0.012, attack: 0.1, wet: 0.3 }); },
  tape: () => { thump(200, 0.08, 0.25, 0, 3); noise(0.05, { gain: 0.12, type: 'bandpass', freq: 1500, wet: 0 }); },
  match: () => { pluck(987.8, 0, 0.07, 0.4); pluck(1318.5, 0.07, 0.07, 0.5); pluck(1975.5, 0.14, 0.06, 0.8); },
  nomatch: () => { tone(160, 0.12, { type: 'square', gain: 0.05, filter: 900, attack: 0.002, wet: 0 }); tone(160, 0.12, { type: 'square', gain: 0.05, filter: 900, when: 0.15, attack: 0.002, wet: 0 }); },
  type: () => tone(1700 + Math.random() * 400, 0.02, { type: 'sine', gain: 0.03, attack: 0.001, wet: 0 }),
  // casino
  chip: () => { for (let i = 0; i < 3; i++) tone(3200 + i * 420 + Math.random() * 300, 0.05, { type: 'sine', gain: 0.03, when: i * 0.028, attack: 0.001, wet: 0.05, pan: (i - 1) * 0.3 }); noise(0.03, { gain: 0.05, type: 'bandpass', freq: 5200, q: 3, wet: 0 }); },
  cardDeal: () => { noise(0.07, { gain: 0.09, type: 'bandpass', freq: 2600, endFreq: 4200, q: 1.2, attack: 0.01, wet: 0.05, pan: 0.3 }); thump(420, 0.03, 0.08, 0.06, 2); },
  wheel: () => { for (let i = 0; i < 26; i++) { const tt = Math.pow(i / 26, 1.7) * 3.6; tone(2600, 0.015, { type: 'square', gain: 0.018, when: tt, filter: 5000, wet: 0.05, pan: Math.sin(i) * 0.5 }); } noise(3.6, { gain: 0.035, type: 'bandpass', freq: 900, endFreq: 300, q: 0.8, attack: 0.2, wet: 0.1 }); },
  reelStop: () => { thump(160, 0.09, 0.3, 0, 3); noise(0.03, { gain: 0.08, type: 'highpass', freq: 3000, wet: 0 }); },
  jackpot: () => { [784, 988, 1175, 1568, 1975.5, 2349.3].forEach((f, i) => pluck(f, i * 0.07, 0.06, 0.8, (i % 2 ? 0.4 : -0.4))); for (let i = 0; i < 14; i++) tone(2093 + (i % 4) * 300, 0.12, { type: 'square', gain: 0.012, when: 0.5 + i * 0.06, filter: 5000, wet: 0.3 }); glints(6, 0.4, 3136, 0.014); },
  tumbler: () => { noise(0.012, { gain: 0.16, type: 'highpass', freq: 3500, wet: 0 }); thump(700, 0.03, 0.12, 0, 2); },
  vault: () => { thump(55, 0.9, 0.6, 0, 4); noise(1.2, { gain: 0.08, type: 'lowpass', freq: 600, endFreq: 150, attack: 0.3, wet: 0.4 }); [523.3, 659.3, 784, 1046.5].forEach((f, i) => pluck(f, 0.6 + i * 0.08, 0.06, 1.2)); },
  scan: () => { tone(600, 0.9, { type: 'sine', gain: 0.03, slide: 1600, wet: 0.2 }); for (let i = 0; i < 6; i++) tone(2400, 0.03, { type: 'square', gain: 0.02, when: 0.1 + i * 0.13, wet: 0 }); },
  /** the photo booth's one big shot: a hard mechanical clack, a deep body thump and the flash unit's whine dying away */
  bigShutter: () => {
    noise(0.018, { gain: 0.55, type: 'highpass', freq: 2600, wet: 0 });
    thump(70, 0.55, 0.85, 0, 7);
    thump(140, 0.18, 0.5, 0.01, 5);
    noise(0.09, { gain: 0.35, type: 'bandpass', freq: 1400, q: 1.2, wet: 0.25, when: 0.012 });
    noise(0.04, { gain: 0.25, type: 'bandpass', freq: 2400, q: 2, wet: 0.1, when: 0.11 });
    thump(260, 0.07, 0.25, 0.11, 3);
    tone(3800, 0.7, { type: 'sine', gain: 0.018, slide: 900, when: 0.05, wet: 0.4 });
  },
  stamp: () => { thump(100, 0.28, 0.6, 0, 5); noise(0.09, { gain: 0.3, type: 'lowpass', freq: 1800, wet: 0.2 }); noise(0.04, { gain: 0.12, type: 'highpass', freq: 3500, wet: 0, when: 0.005 }); },
  muffle: () => { tone(160, 0.5, { type: 'sawtooth', gain: 0.06, filter: 380, slide: 90, wet: 0.2 }); noise(0.3, { gain: 0.08, type: 'lowpass', freq: 400, wet: 0.2 }); },

  /** End-of-game stingers. The Mafia's is the centrepiece. */
  stinger: (team: 'town' | 'mafia' | 'neutral' | 'draw') => {
    if (team === 'mafia') {
      [0, 0.75, 1.65].forEach((w, i) => heartbeat(w, 0.55 - i * 0.08)); // slowing heartbeat...
      // ...then it stops. Silence, then the hit.
      const hit = 2.9;
      thump(32, 3, 0.9, hit, 10);
      noise(3.5, { gain: 0.35, type: 'lowpass', freq: 2500, endFreq: 80, wet: 0.8, when: hit });
      brass([65.4, 77.8, 92.5, 98], hit, 3.4, 0.11, 1600); // C minor cluster with a tritone bite
      brass([130.8, 155.6, 185], hit + 0.02, 3, 0.06, 2200);
      choir([130.8, 155.6, 196, 233], hit + 0.4, 6, 0.045);
      [0, 1.8, 3.6].forEach((w) => bell(98, hit + 1.2 + w, 0.13, 5)); // funeral bell
      tone(48, 6, { type: 'sawtooth', gain: 0.06, when: hit + 0.2, filter: 300, wet: 0.5 }); // drone
      for (let i = 0; i < 6; i++) tone(1200 - i * 90, 0.12, { type: 'square', gain: 0.012, when: hit + 3 + i * 0.4, wet: 0.6 }); // music box, falling
    } else if (team === 'town') {
      noise(0.9, { gain: 0.06, type: 'bandpass', freq: 3000, q: 1, attack: 0.8, wet: 0.2 }); // snare roll swell
      brass([261.6, 329.6, 392], 0.9, 1.4, 0.08, 3000);
      brass([349.2, 440, 523.3], 1.5, 1.2, 0.08, 3200);
      brass([392, 493.9, 587.3, 784], 2.1, 2.6, 0.09, 3600);
      [784, 988, 1175, 1568].forEach((f, i) => bell(f, 2.1 + i * 0.12, 0.05, 3));
      thump(80, 0.4, 0.4, 2.1, 3);
    } else if (team === 'neutral') {
      [392, 523, 392, 659, 587, 523].forEach((f, i) => tone(f, 0.25, { type: 'square', gain: 0.05, when: i * 0.18, detune: Math.sin(i) * 40, filter: 2200 }));
      tone(196, 1.4, { type: 'sawtooth', gain: 0.05, when: 1.1, slide: 98, filter: 900 });
    } else {
      noise(4, { gain: 0.06, type: 'bandpass', freq: 500, endFreq: 250, attack: 1.5, wet: 0.6 });
      bell(110, 0.5, 0.12, 6);
    }
  },
  win: () => sfx.stinger('town'),
  lose: () => sfx.stinger('mafia')
};

// ---------------------------------------------------------------------------- haptics
/** Vibration patterns that go with the sounds (Android; iOS browsers ignore vibration). */
const HAPTIC: Partial<Record<keyof typeof sfx, number | number[]>> = {
  click: 6, select: 12, notify: [30, 60, 30], vote: 20, gavel: [45], tick: 5, stamp: 30, scan: [8, 40, 8],
  stab: [60, 30, 120], knife: [40, 20, 80], gunshot: [90], gunCock: [12, 30, 12], explosion: [220, 60, 220],
  death: [250, 80, 400], heartbreak: [40, 90, 40], shield: [30, 40, 60], angel: [15, 60, 15, 60, 15], lock: 25,
  glitch: [10, 20, 10], scream: [140, 50, 220, 40, 300], levelUp: [20, 40, 20, 40, 60], night: [20], day: [20], reveal: [30, 50, 80], dice: [8, 30, 8, 30, 8],
  success: [10, 40, 10, 40, 25], chip: 6, cardDeal: 5, reelStop: 12, jackpot: [30, 40, 30, 40, 60], tumbler: 18, vault: [60, 60, 120], pop: 8, yes: [12, 50, 12], no: [35], maybe: [8, 30, 8], unlock: [10, 50, 20], shutter: [6, 60, 6], match: [10, 40, 25], nomatch: [30, 60, 30], error: [25, 40, 25],
  wishFanfare: [40, 60, 40, 60, 140], wishItem: [18], coin: 10, whoosh: [12]
};
let lastBuzz = 0;
export function buzz(pattern: number | number[]) {
  try {
    if (getPrefs().haptics === false || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
    const now = Date.now();
    if (now - lastBuzz < 40 && typeof pattern === 'number' && pattern < 20) return; // no buzz spam on rapid taps
    lastBuzz = now;
    navigator.vibrate(pattern);
  } catch { /* noop */ }
}
for (const [name, pattern] of Object.entries(HAPTIC) as [keyof typeof sfx, number | number[]][]) {
  const play = sfx[name] as (...a: unknown[]) => void;
  (sfx as Record<string, unknown>)[name] = (...a: unknown[]) => {
    buzz(pattern);
    return play(...a);
  };
}

// ---------------------------------------------------------------------------- tension
let urgency = 0;
/** 0 = normal, 1 = the last seconds of a timer: music gets brighter, faster and louder. */
export function setUrgency(level: number) {
  const c = ctx;
  const next = Math.max(0, Math.min(1, level));
  if (Math.abs(next - urgency) < 0.05) return;
  urgency = next;
  if (!c || !musicNodes || !musicGain || !musicMood) return;
  const mood = MOODS[musicMood];
  const at = c.currentTime + 0.6;
  musicNodes.filter.frequency.linearRampToValueAtTime(mood.cutoff * (1 + urgency * 1.6), at);
  musicNodes.lfo.frequency.linearRampToValueAtTime(mood.rate * (1 + urgency * 6), at);
  musicGain.gain.linearRampToValueAtTime(mood.gain * (1 + urgency * 0.5), at);
  musicNodes.osc.forEach((o) => o.detune.linearRampToValueAtTime((urgency * 25) * (Math.random() > 0.5 ? 1 : -1), at));
}

// ---------------------------------------------------------------------------- music
const MOODS: Record<Mood, { notes: number[]; cutoff: number; rate: number; gain: number; pulse: number | null }> = {
  menu: { notes: [65.4, 98, 116.5, 155.6], cutoff: 520, rate: 0.06, gain: 0.16, pulse: null },
  night: { notes: [55, 82.4, 98, 130.8], cutoff: 380, rate: 0.04, gain: 0.18, pulse: 1150 }, // heartbeat
  day: { notes: [87.3, 130.8, 174.6, 220], cutoff: 900, rate: 0.1, gain: 0.12, pulse: null },
  tense: { notes: [61.7, 92.5, 123.5, 146.8], cutoff: 750, rate: 0.3, gain: 0.17, pulse: 500 } // ticking clock
};

export function setMusicMood(m: Mood) {
  if (m === musicMood) return;
  const changed = musicMood !== null;
  musicMood = m;
  urgency = 0;
  // swell: dip the old mood, then let the new one rise
  if (changed && ctx && musicGain && musicNodes) {
    const g = musicGain.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(g.value * 0.25, ctx.currentTime + 0.7);
    setTimeout(syncMusic, 650);
    return;
  }
  syncMusic();
}

function schedulePulse() {
  if (pulseTimer) clearTimeout(pulseTimer);
  pulseTimer = null;
  if (!musicMood || !getPrefs().music) return;
  const mood = MOODS[musicMood];
  if (!mood.pulse) return;
  const beat = () => {
    if (!ctx || !musicMood || !getPrefs().music || !MOODS[musicMood].pulse) return;
    const prev = getPrefs().sfx;
    // pulses belong to the music, so they play even with SFX off
    if (musicMood === 'night') {
      if (prev) heartbeat(0, 0.18);
    } else if (prev) {
      tone(2200, 0.02, { type: 'square', gain: 0.015, wet: 0.2 });
    }
    pulseTimer = setTimeout(beat, MOODS[musicMood].pulse!);
  };
  pulseTimer = setTimeout(beat, mood.pulse);
}

function stopMusic() {
  if (pulseTimer) clearTimeout(pulseTimer);
  pulseTimer = null;
  if (!musicNodes || !ctx || !musicGain) return;
  musicGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
  const nodes = musicNodes;
  musicNodes = null;
  setTimeout(() => {
    nodes.osc.forEach((o) => { try { o.stop(); } catch { /* noop */ } });
    try { nodes.lfo.stop(); } catch { /* noop */ }
  }, 1200);
}

export function syncMusic() {
  const c = ensure();
  if (!c || !musicGain) return;
  // no music in lite mode: a dozen oscillators and a reverb running non-stop are what drain a phone most
  const want = getPrefs().music && musicMood && saverLevel() < 3;
  if (want) touchSound();
  if (!want) return stopMusic();
  const mood = MOODS[musicMood!];
  schedulePulse();
  if (musicNodes) {
    musicNodes.osc.forEach((o, i) => o.frequency.linearRampToValueAtTime(mood.notes[i % mood.notes.length] * (i >= mood.notes.length ? 2.003 : 1), c.currentTime + 2));
    musicNodes.filter.frequency.linearRampToValueAtTime(mood.cutoff, c.currentTime + 2);
    musicNodes.lfo.frequency.linearRampToValueAtTime(mood.rate, c.currentTime + 2);
    musicGain.gain.linearRampToValueAtTime(mood.gain, c.currentTime + 2.4);
    musicNodes.osc.forEach((o) => o.detune.linearRampToValueAtTime(0, c.currentTime + 1));
    return;
  }
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = mood.cutoff;
  filter.Q.value = 3;
  const lfo = c.createOscillator();
  lfo.frequency.value = mood.rate;
  const lfoGain = c.createGain();
  lfoGain.gain.value = mood.cutoff * 0.5;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
  const osc: OscillatorNode[] = [];
  for (let i = 0; i < mood.notes.length * 2; i++) {
    const o = c.createOscillator();
    o.type = i % 2 ? 'sawtooth' : 'triangle';
    o.frequency.value = mood.notes[i % mood.notes.length] * (i >= mood.notes.length ? 2.003 : 1);
    o.detune.value = (i % 3) * 7 - 7;
    const g = c.createGain();
    g.gain.value = i >= mood.notes.length ? 0.025 : 0.07;
    o.connect(g).connect(filter);
    o.start();
    osc.push(o);
  }
  filter.connect(musicGain);
  const wet = c.createGain();
  wet.gain.value = 0.4;
  filter.connect(wet).connect(reverbSend!);
  musicGain.gain.setValueAtTime(0, c.currentTime);
  musicGain.gain.linearRampToValueAtTime(mood.gain, c.currentTime + 3);
  musicNodes = { osc, lfo, filter };
}

/* ---------------------------------------------------------------- spoken lines
 * Voices go through the same AudioContext as the effects. Phones (iPhones most of all) unlock it on the
 * first tap and keep it unlocked; a fresh <audio> element per line would be blocked whenever no tap came
 * just before. Voices skip the effects chain and have their own gain, so they stay clear and dry. */
let voiceGain: GainNode | null = null;
let voiceSrc: AudioBufferSourceNode | null = null;
export async function decodeClip(data: ArrayBuffer): Promise<AudioBuffer | null> {
  const c = ensure();
  if (!c) return null;
  try { return await c.decodeAudioData(data.slice(0)); } catch { return null; }
}
export function playClip(buf: AudioBuffer, volume: number, onEnd: () => void): boolean {
  const c = ensure();
  if (!c) return false;
  touchSound();
  if (c.state === 'suspended') c.resume().catch(() => {});
  if (!voiceGain) { voiceGain = c.createGain(); voiceGain.connect(c.destination); }
  voiceGain.gain.value = volume;
  const s = c.createBufferSource();
  s.buffer = buf;
  s.connect(voiceGain);
  s.onended = () => { if (voiceSrc === s) voiceSrc = null; onEnd(); };
  // the music steps back while someone speaks
  if (musicGain) { const g = musicGain.gain; const v = g.value; g.setTargetAtTime(v * 0.35, c.currentTime, 0.08); s.addEventListener('ended', () => g.setTargetAtTime(v, c.currentTime, 0.3)); }
  s.start(0, leadIn(buf));
  voiceSrc = s;
  return true;
}
/** Where the voice starts: recordings often open with a moment of silence, which would feel like lag. */
const leads = new WeakMap<AudioBuffer, number>();
export function leadIn(buf: AudioBuffer): number {
  const known = leads.get(buf);
  if (known !== undefined) return known;
  const d = buf.getChannelData(0);
  let i = 0;
  while (i < d.length && Math.abs(d[i]) < 0.02) i++;
  const at = i >= d.length ? 0 : Math.max(0, i / buf.sampleRate - 0.03);
  leads.set(buf, at);
  return at;
}
export function stopClip() { try { voiceSrc?.stop(); } catch { /* already done */ } voiceSrc = null; }
