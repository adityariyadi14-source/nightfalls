/* ============================================================ keeping it smooth
 * Skins are drawn as SVG, and most of their life comes from SMIL (<animate>, <animateTransform>).
 * SMIL is slow: the browser re-runs styles for the whole page every frame for it, on the main thread.
 * Measured in Chrome, 200 twinkling stars cost ~500 ms of every 3 s as SMIL and ~2 ms as the same
 * animation done the CSS way. A page full of skins had several hundred, which is where the frame
 * drops on phones and iPads came from.
 *
 * So, without touching the drawings, every looping SMIL animation is turned into a Web Animation
 * (Element.animate) with the same values, timing and easing as it shows up, and the SMIL one is ended.
 * Anything this cannot copy exactly (motion paths, event-based begins, unusual attributes) is left
 * as SMIL. On top of that, anything scrolled out of sight rests until it comes back. */

import { getPrefs, onPrefs } from './prefs';
import { liteOn, saverLevel } from './motion';
import { parseHash } from './router';
import { coverActive } from './cover';
import { capFrames, holdFrames } from './raf';
import { MotionGlobalConfig } from 'framer-motion';
import { syncMusic } from './audio';
import { setPrefs } from './prefs';
import { toast } from './toast';
import { t } from './i18n';

const SMIL = 'animate,animateTransform,animateMotion,set';
type Anim = SVGAnimationElement & { endElement?: () => void };
const done = new WeakSet<Element>();
const watched = new WeakSet<Element>();
/** the Web Animations made for each outermost svg, so they can rest off screen */
const anims = new WeakMap<SVGSVGElement, Animation[]>();
/** svgs whose SMIL is all converted: their SMIL clock can stay paused for good */
const allDone = new WeakSet<SVGSVGElement>();
let io: IntersectionObserver | null = null;

const sec = (v: string | null): number | null => {
  if (!v) return 0;
  const s = v.trim();
  const m = /^(-?[\d.]+)(ms|s|min|h)?$/.exec(s);
  if (!m) return null;
  const n = parseFloat(m[1]);
  return m[2] === 'ms' ? n / 1000 : m[2] === 'min' ? n * 60 : m[2] === 'h' ? n * 3600 : n;
};
const nums = (v: string) => v.trim().split(/[\s,]+/).filter(Boolean).map(Number);

const cssOk = (prop: string, val: string) => { try { return CSS.supports(prop, val); } catch { return false; } };

/** A SMIL value for an attribute, as a CSS value; null when it can't be copied. */
function cssValue(attr: string, v: string): string | null {
  const s = v.trim();
  if (!s || s.includes('url(')) return null;
  switch (attr) {
    case 'opacity': case 'fill-opacity': case 'stroke-opacity': return isNaN(Number(s)) ? null : s;
    case 'r': case 'cx': case 'cy': case 'rx': case 'ry': case 'stroke-width': case 'stroke-dashoffset':
      return isNaN(Number(s)) ? null : `${s}px`;
    case 'fill': case 'stroke': case 'stop-color': return s;
    // a path's shape and a rect's place: CSS properties in Chrome and Firefox; where the browser lacks them,
    // cssOk below says no and the SMIL stays
    case 'd': return /^[Mm]/.test(s) && !s.includes('"') ? `path("${s.replace(/\s+/g, ' ')}")` : null;
    case 'x': case 'y': return isNaN(Number(s)) ? null : `${s}px`;
    default: return null;
  }
}
const PROP: Record<string, string> = { 'fill-opacity': 'fillOpacity', 'stroke-opacity': 'strokeOpacity', 'stroke-width': 'strokeWidth', 'stroke-dashoffset': 'strokeDashoffset', 'stop-color': 'stopColor' };

/** One animateTransform value as a CSS transform. */
function cssTransform(type: string, v: string): string | null {
  const n = nums(v);
  if (n.some(isNaN) || !n.length) return null;
  switch (type) {
    case 'translate': return `translate(${n[0]}px, ${n[1] ?? 0}px)`;
    case 'scale': return `scale(${n[0]}, ${n[1] ?? n[0]})`;
    case 'rotate': { const [a, x = 0, y = 0] = n; return `translate(${x}px, ${y}px) rotate(${a}deg) translate(${-x}px, ${-y}px)`; }
    case 'skewX': return `skewX(${n[0]}deg)`;
    case 'skewY': return `skewY(${n[0]}deg)`;
    default: return null;
  }
}
/** The element's own transform attribute as CSS (for additive="sum"); null when it can't be read. */
function attrTransform(el: Element): string | null {
  const t = el.getAttribute('transform');
  if (!t) return '';
  let out = '';
  const re = /(\w+)\s*\(([^)]*)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const c = m[1] === 'matrix' ? (() => { const n = nums(m![2]); return n.length === 6 ? `matrix(${n.join(',')})` : null; })() : cssTransform(m[1], m[2]);
    if (c == null) return null;
    out += ` ${c}`;
  }
  return out.trim();
}

/** Where on a motion path to be, sampled evenly along it (animateMotion's default, paced: a steady speed). */
function motionPoints(d: string): [number, number][] | null {
  try {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    const len = p.getTotalLength();
    if (!(len > 0)) return null;
    const n = Math.max(12, Math.min(48, Math.ceil(len / 4)));
    const out: [number, number][] = [];
    for (let i = 0; i <= n; i++) { const pt = p.getPointAtLength((len * i) / n); out.push([+pt.x.toFixed(2), +pt.y.toFixed(2)]); }
    return out.some(([x, y]) => isNaN(x) || isNaN(y)) ? null : out;
  } catch { return null; }
}
/** An animateMotion along a path, as a Web Animation of translate() steps. */
function convertMotion(a: Anim, target: SVGElement, dur: number, begin: number): Animation | null {
  for (const attr of ['values', 'from', 'to', 'by', 'keyPoints', 'keyTimes', 'rotate']) if (a.hasAttribute(attr) && !(attr === 'rotate' && a.getAttribute('rotate') === '0')) return null;
  const mode = a.getAttribute('calcMode');
  if (mode && mode !== 'paced' && mode !== 'linear') return null;
  if (a.querySelector('mpath')) return null;
  const d = a.getAttribute('path');
  if (!d) return null;
  // one transform per element in CSS: anything else moving it stays SMIL
  if (target.querySelectorAll(':scope > animateMotion, :scope > animateTransform').length > 1) return null;
  const base = attrTransform(target);
  if (base == null) return null;
  const pts = motionPoints(d);
  if (!pts) return null;
  const keyframes: Keyframe[] = pts.map(([x, y], i) => ({ transform: `translate(${x}px, ${y}px) ${base}`.trim(), offset: i / (pts.length - 1), easing: 'linear' }));
  target.style.transformBox = 'view-box'; target.style.transformOrigin = '0 0';
  let anim: Animation;
  try { anim = target.animate(keyframes, { duration: dur * 1000, delay: begin * 1000, iterations: Infinity, fill: 'none' }); } catch { return null; }
  // A motion path adds its own move on top of every transform, the CSS one included, and Safari keeps it running
  // after endElement() (or holds it where it was when the drawing is paused): the element then moved twice as far,
  // round a point off to the side (Nine-Tail's foxfires flew all over the screen). With an empty path it adds nothing.
  try { a.setAttribute('data-nf-path', d); a.setAttribute('path', 'M0 0'); a.setAttribute('begin', 'indefinite'); a.endElement?.(); } catch { /* ignore */ }
  return anim;
}

/** Turns one SMIL element into a Web Animation. Returns it, or null to leave the SMIL alone.
 *  `busy`: the element already has a CSS animation (read beforehand, see convertSvg). */
function convert(a: Anim, busy: boolean): Animation | null {
  if (a.getAttribute('repeatCount') !== 'indefinite' || a.hasAttribute('repeatDur') || a.hasAttribute('href') || a.hasAttribute('xlink:href') || a.hasAttribute('by')) return null;
  if (a.hasAttribute('end') || (a.getAttribute('additive') === 'sum' && a.tagName !== 'animateTransform') || a.getAttribute('accumulate') === 'sum') return null;
  const dur = sec(a.getAttribute('dur'));
  const begin = sec(a.getAttribute('begin'));
  if (!dur || dur <= 0 || begin == null) return null;
  const target = a.parentElement;
  if (!target || !(target instanceof SVGElement)) return null;
  // a CSS animation already on the element wins over SMIL; leave those as they are
  if (busy) return null;
  if (a.tagName === 'animateMotion') return convertMotion(a, target, dur, begin);
  const raw = a.getAttribute('values') ?? (a.hasAttribute('from') && a.hasAttribute('to') ? `${a.getAttribute('from')};${a.getAttribute('to')}` : null);
  if (!raw) return null;
  const vals = raw.split(';').map((s) => s.trim()).filter((s, i, arr) => s !== '' || i < arr.length - 1);
  if (vals.length < 2) return null;
  const mode = a.getAttribute('calcMode') ?? (a.tagName === 'animateMotion' ? 'paced' : 'linear');
  if (mode === 'paced' && vals.length > 2) return null;
  const kt = a.getAttribute('keyTimes') ? a.getAttribute('keyTimes')!.split(';').map((s) => Number(s.trim())) : null;
  if (kt && (kt.length !== vals.length || kt.some(isNaN))) return null;
  const splines = mode === 'spline' ? (a.getAttribute('keySplines') ?? '').split(';').map((s) => nums(s)).filter((s) => s.length) : null;
  if (splines && (splines.length !== vals.length - 1 || splines.some((s) => s.length !== 4 || s.some(isNaN)))) return null;

  let prop: string;
  let frames: (string | null)[];
  if (a.tagName === 'animateTransform') {
    if (a.getAttribute('attributeName') !== 'transform') return null;
    const type = a.getAttribute('type') ?? 'translate';
    // two animateTransforms on one element add up in SMIL; CSS has one transform, so leave those
    if (target.querySelectorAll(':scope > animateTransform, :scope > animateMotion').length > 1) return null;
    const base = a.getAttribute('additive') === 'sum' ? attrTransform(target) : '';
    if (base == null) return null;
    prop = 'transform';
    frames = vals.map((v) => { const c = cssTransform(type, v); return c == null ? null : `${base} ${c}`.trim(); });
  } else if (a.tagName === 'animate') {
    const attr = a.getAttribute('attributeName') ?? '';
    if (attr === 'd' && target.tagName !== 'path') return null;
    if ((attr === 'x' || attr === 'y') && target.tagName !== 'rect' && target.tagName !== 'image') return null;
    const first = cssValue(attr, vals[0]);
    if (first == null || !cssOk(attr, first)) return null;
    prop = PROP[attr] ?? attr;
    frames = vals.map((v) => cssValue(attr, v));
  } else return null;
  if (frames.some((f) => f == null)) return null;

  const n = frames.length;
  const offs = kt ?? frames.map((_, i) => (mode === 'discrete' ? i / n : i / (n - 1)));
  const keyframes: Keyframe[] = frames.map((f, i) => {
    const k: Keyframe = { [prop]: f!, offset: offs[i] };
    if (mode === 'discrete') k.easing = 'steps(1, end)';
    else if (splines && i < n - 1) k.easing = `cubic-bezier(${splines[i].join(',')})`;
    else k.easing = 'linear';
    return k;
  });
  // discrete holds the last value to the end of the loop
  if (mode === 'discrete' && offs[n - 1] < 1) keyframes.push({ [prop]: frames[n - 1]!, offset: 1 });
  if (prop === 'transform') { (target as SVGElement).style.transformBox = 'view-box'; (target as SVGElement).style.transformOrigin = '0 0'; }
  let anim: Animation;
  try {
    anim = target.animate(keyframes, { duration: dur * 1000, delay: begin * 1000, iterations: Infinity, fill: 'none' });
  } catch { return null; }
  // stop the SMIL one: no more ticks for it
  try { a.setAttribute('begin', 'indefinite'); a.endElement?.(); } catch { /* ignore */ }
  return anim;
}

function convertSvg(svg: SVGSVGElement) {
  if (svg.closest('.fx-still')) return; // Still keeps these paused on purpose
  if (lite) return; // lite mode freezes them instead (freezeAll)
  const list = anims.get(svg) ?? [];
  let left = 0;
  const fresh: Anim[] = [];
  for (const el of svg.querySelectorAll<Anim>(SMIL)) { if (!done.has(el)) { done.add(el); fresh.push(el); } }
  // every style is read first, then the animations are made: reading a style between two of them made the
  // browser redo the page's styles once per animation, so a skin with eighty of them froze the screen for a
  // moment each time it appeared (Luna changing face or pose mid-game, a new skin in a list)
  const busy = fresh.map((el) => { const t = el.parentElement; if (!t) return true; try { return getComputedStyle(t).animationName !== 'none'; } catch { return true; } });
  fresh.forEach((el, k) => { const a = convert(el, busy[k]); if (a) list.push(a); else left++; });
  anims.set(svg, list);
  if (!left && !svg.querySelector('[data-nf-smil-keep]')) { allDone.add(svg); try { svg.pauseAnimations(); } catch { /* not animated */ } }
  if (svg.hasAttribute('data-off')) list.forEach((x) => x.pause());
}

function setOff(el: Element, off: boolean) {
  if (off === el.hasAttribute('data-off')) return;
  if (off) el.setAttribute('data-off', ''); else el.removeAttribute('data-off');
  const svg = el as SVGSVGElement;
  if (!off && el.closest('[data-rest]')) return; // a resting thumbnail stays still
  for (const a of anims.get(svg) ?? []) { if (off) a.pause(); else a.play(); }
  if (typeof svg.pauseAnimations === 'function' && !allDone.has(svg) && !svg.closest('.fx-still')) { if (off) svg.pauseAnimations(); else svg.unpauseAnimations(); }
}

let smilOn = true;
function look(svg: SVGSVGElement) {
  if (svg.closest('.fx-still')) return; // Still already pauses these and owns their timeline.
  const hasSmil = svg.querySelector(SMIL);
  if (hasSmil && smilOn) convertSvg(svg);
  if (!io || watched.has(svg)) return;
  if (hasSmil || svg.hasAttribute('data-evolution') || svg.querySelector('[class*="skin-"],[class*="cons-"],[class*="luna-"],[class*="xmas-"],[style*="animation"]') || /skin-|cons-|luna-/.test(svg.getAttribute('class') ?? '')) { watched.add(svg); io.observe(svg); }
}
/** the outermost drawing an element sits in (itself when it is one), or null outside any drawing */
function outerSvg(el: Element): SVGSVGElement | null {
  let s = el.closest('svg');
  while (s?.ownerSVGElement) s = s.ownerSVGElement;
  return s;
}
/* Only what was just added is looked at. Going over every drawing in the page after each change (a toast, a tab,
 * a countdown that adds a digit) cost a closet or a wish screen with hundreds of skins a few milliseconds each
 * time, on the same thread that draws the frames. */
function scanIn(roots: Element[]) {
  const svgs = new Set<SVGSVGElement>();
  const anim = new Set<Element>();
  const skins = new Set<Element>();
  for (const r of roots) {
    if (!r.isConnected) continue;
    const o = outerSvg(r);
    if (o) svgs.add(o);
    for (const s of r.querySelectorAll('svg')) if (!s.ownerSVGElement) svgs.add(s);
    if (r.matches('[data-anim]')) anim.add(r);
    for (const el of r.querySelectorAll('[data-anim]')) anim.add(el);
    if (saver) {
      if (r.matches('[data-skin]')) skins.add(r);
      for (const el of r.querySelectorAll('[data-skin]')) skins.add(el);
    }
  }
  for (const s of svgs) look(s);
  if (io) for (const el of anim) if (!watched.has(el)) { watched.add(el); io.observe(el); }
  for (const el of skins) restSkin(el, lite || (Number(el.getAttribute('data-skin')) < SMALL[saverLevel()] && !el.closest('[data-live]')));
  if (lite) freezeIn(roots, svgs);
}
function scan() {
  for (const svg of document.querySelectorAll('svg')) if (!svg.ownerSVGElement) look(svg);
  if (io) for (const el of document.querySelectorAll('[data-anim]')) if (!watched.has(el)) { watched.add(el); io.observe(el); }
  // battery saver: small skins (thumbnails, lists, the little avatars) hold still; in lite mode every one does
  if (saver) for (const el of document.querySelectorAll('[data-skin]')) restSkin(el, lite || (Number(el.getAttribute('data-skin')) < SMALL[saverLevel()] && !el.closest('[data-live]')));
  else for (const el of document.querySelectorAll('[data-rest]')) restSkin(el, false);
  if (lite) freezeAll();
}

/* ------------------------------------------------------------ lite mode
 * The Battery saver the player turned on themselves (prefs.saver === true): everything holds still.
 *  - html.lite (styles.css): CSS animations jump to their end, transitions are instant, no backdrop blur
 *  - framer-motion skips every animation to its last frame (MotionGlobalConfig.skipAnimations)
 *  - every SVG drawing (skins, frames, borders) and every looping Web Animation stops on a good frame
 *  - effects that check isCalm()/useCalm() (lib/motion.ts) stay off: the intro, fireworks, the rain, snow...
 * Gameplay, timers and messages are untouched, so a lite player plays with everyone else as before. */
let lite = false;
const frozenSvg = new Set<SVGSVGElement>();
const frozenAnims = new Set<Animation>();
function freezeAll() {
  for (const svg of document.querySelectorAll('svg')) {
    if (svg.ownerSVGElement || frozenSvg.has(svg) || !svg.querySelector(SMIL)) continue;
    try { svg.pauseAnimations(); svg.setCurrentTime(0.9); frozenSvg.add(svg); } catch { /* not animated */ }
  }
  for (const a of document.getAnimations()) {
    // CSS loops already end at once under html.lite (one short iteration), so only scripted loops are left here
    if (a.playState !== 'running') continue;
    if (a.effect?.getComputedTiming().iterations !== Infinity) continue;
    try { a.currentTime = 900; a.pause(); frozenAnims.add(a); } catch { /* finished or gone */ }
  }
}
function freezeIn(roots: Element[], svgs: Set<SVGSVGElement>) {
  for (const svg of svgs) {
    if (frozenSvg.has(svg) || !svg.querySelector(SMIL)) continue;
    try { svg.pauseAnimations(); svg.setCurrentTime(0.9); frozenSvg.add(svg); } catch { /* not animated */ }
  }
  for (const r of roots) {
    if (!r.isConnected) continue;
    for (const a of r.getAnimations({ subtree: true })) {
      if (a.playState !== 'running' || a.effect?.getComputedTiming().iterations !== Infinity) continue;
      try { a.currentTime = 900; a.pause(); frozenAnims.add(a); } catch { /* finished or gone */ }
    }
  }
}
function thawAll() {
  for (const svg of frozenSvg) {
    try { if (svg.isConnected && !svg.closest('.fx-still,[data-rest]') && !svg.hasAttribute('data-off')) svg.unpauseAnimations(); } catch { /* gone */ }
  }
  frozenSvg.clear();
  for (const a of frozenAnims) {
    try { if (!((a.effect as KeyframeEffect | null)?.target as Element | null)?.closest('[data-off],[data-rest]')) a.play(); } catch { /* gone */ }
  }
  frozenAnims.clear();
}
function applyLite() {
  const on = liteOn();
  if (on === lite) return;
  lite = on;
  document.documentElement.classList.toggle('lite', on);
  MotionGlobalConfig.skipAnimations = on;
  if (!on) thawAll();
  syncMusic(); // lite mode has no music
}

/* ------------------------------------------------------------ a phone that cannot keep up
 * Most players never open Settings. On a touch screen whose player has not chosen either way, the frame
 * rate is sampled while they are actually using the game (a touch in the last few seconds): if it stays
 * under LAG_FPS for most of LAG_SECONDS such seconds, the full lite mode is switched on (prefs.autoLite)
 * and the player is told; turning the Battery saver off in Settings is final (prefs.saver === false). */
const LAG_FPS = 45;
const LAG_SECONDS = 20;
let lagBad = 0, lagSeen = 0;
let lagLoop = false;
const lagWanted = () => { const p = getPrefs(); return p.saverLevel === undefined && p.saver === undefined && p.autoLite === undefined && coarse(); };
/** It samples only while someone is touching the screen (it stops itself a moment after the last touch and
 *  starts again on the next one): a frame loop running forever would itself keep the phone warm. */
function watchLag() {
  if (lagLoop || !lagWanted()) return;
  lagLoop = true;
  let frames = 0, from = performance.now();
  const loop = (ts: number) => {
    if (!lagWanted() || Date.now() - lastInput > 1200) { lagLoop = false; return; } // the player chose, or nobody is touching
    frames++;
    if (ts - from >= 1000) {
      const fps = (frames * 1000) / (ts - from);
      // count only seconds when someone is using it, with the page up and nothing loading
      if (!sleeping && document.visibilityState === 'visible' && performance.now() > 12000) {
        lagSeen++;
        if (fps < LAG_FPS) lagBad++;
        if (lagSeen >= LAG_SECONDS) {
          if (lagBad >= LAG_SECONDS * 0.6) {
            setPrefs({ autoLite: true });
            toast(t('This phone was struggling, so the Battery saver is on: lighter effects, no music. You can turn it off in Settings.'), 'info', 7000);
            return;
          }
          lagSeen = 0; lagBad = 0;
        }
      }
      frames = 0; from = ts;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------ battery saver
 * On phones and tablets (or when chosen in Settings):
 *  - a skin drawn smaller than SMALL px holds still on a good frame; the big one you are looking at
 *    keeps moving
 *  - after IDLE_MS without a touch, the menus stop animating altogether, and wake on the next touch.
 *    A still screen costs the phone next to nothing, which is what keeps it cool.
 * Games in progress and full-screen moments (wishes, advent doors, minigames) never sleep. */
/** per saver level: skins drawn smaller than this hold still, and how long menus wait before resting */
const SMALL = [0, 60, 100, 200, Infinity, Infinity];
const IDLE_MS = [0, 10000, 6000, 4000, 3000, 3000];
let saver = false;
const coarse = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
export const saverOn = () => saverLevel() >= 1;

function restSkin(el: Element, rest: boolean) {
  if (el.closest('.fx-still')) return;
  if (rest === el.hasAttribute('data-rest')) return;
  if (rest) el.setAttribute('data-rest', ''); else el.removeAttribute('data-rest');
  for (const a of el.getAnimations({ subtree: true })) {
    try {
      if (rest) { if (a.effect?.getComputedTiming().iterations === Infinity) a.currentTime = 900; a.pause(); }
      else if (!((a.effect as KeyframeEffect | null)?.target as Element | null)?.closest('[data-off]')) a.play();
    } catch { /* finished or gone */ }
  }
  for (const svg of el.querySelectorAll('svg')) {
    if (svg.ownerSVGElement) continue;
    try {
      if (rest) { svg.pauseAnimations(); if (!allDone.has(svg)) svg.setCurrentTime(0.9); }
      else if (!allDone.has(svg) && !svg.closest('.fx-still') && !svg.hasAttribute('data-off')) svg.unpauseAnimations();
    } catch { /* not animated */ }
  }
}

/** menus and hubs may sleep; a game in progress may not */
const SLEEPY = new Set(['landing', 'profile', 'account', 'gacha', 'closet', 'shop', 'christmas', 'newyear', 'rewards', 'friends', 'stats', 'settings', 'rules', 'menu', 'undercover', 'coldcase', 'sketch', 'cases', 'deepcover']);
function sleepyRoute() {
  const r = parseHash(window.location.hash) as { name: string; mode?: string; table?: string };
  return SLEEPY.has(r.name) && !r.mode && !r.table;
}
let lastInput = Date.now();
let sleeping = false;
const slept = new Set<Animation>();
const sleptSvg: SVGSVGElement[] = [];
function sleep() {
  sleeping = true;
  document.documentElement.classList.add('nf-idle');
  holdFrames(true);
  for (const a of document.getAnimations()) if (a.playState === 'running') { try { a.pause(); slept.add(a); } catch { /* gone */ } }
  for (const svg of document.querySelectorAll('svg')) {
    if (svg.ownerSVGElement || allDone.has(svg)) continue;
    try { if (!svg.animationsPaused()) { svg.pauseAnimations(); sleptSvg.push(svg); } } catch { /* not animated */ }
  }
}
function wake() {
  lastInput = Date.now();
  capFrames(0);
  if (!lagLoop) watchLag();
  if (!sleeping) return;
  sleeping = false;
  document.documentElement.classList.remove('nf-idle');
  holdFrames(false);
  for (const a of slept) { try { a.play(); } catch { /* gone */ } }
  slept.clear();
  for (const svg of sleptSvg.splice(0)) { try { if (svg.isConnected) svg.unpauseAnimations(); } catch { /* gone */ } }
}
/** frames a second for JS-driven loops once nobody has touched the screen for a moment (full-screen moments
 *  such as a wish keep every frame) */
const IDLE_FPS = [0, 0, 30, 30, 24, 24];
function tick() {
  // a game in progress (a room with friends, a run of Deep Cover) keeps every frame even when nobody touches the
  // screen: watching the Lunas fly is the game. Capped, a phone showed the room at 30 frames a second.
  const playing = !sleepyRoute();
  if (!sleeping && Date.now() - lastInput > 1500 && !coverActive() && !playing) capFrames(IDLE_FPS[saverLevel()]);
  else if (coverActive() || playing) capFrames(0);
  if (sleeping || !saver || document.hidden) return;
  if (Date.now() - lastInput > IDLE_MS[saverLevel()] && !coverActive() && sleepyRoute()) sleep();
}
let level = -1;
function applySaver() {
  const on = saverOn();
  const was = lite;
  applyLite();
  const lv = saverLevel();
  // from the phones' default level up: a blur behind a sticky bar is worked out again on every scroll and every
  // change under it, which in a game is all the time
  document.documentElement.classList.toggle('noblur', lv >= 2);
  if (lv !== level && level !== -1) syncMusic(); // background music stops from Medium up
  if (on === saver && was === lite && lv === level) return;
  level = lv;
  saver = on;
  document.documentElement.classList.toggle('saver', on);
  if (!on) wake();
  scan();
}

let queued = false;
const added: Element[] = [];
function queueScan() {
  if (queued) return;
  queued = true;
  // soon, but after React has finished the update
  setTimeout(() => {
    queued = false;
    release();
    const roots = added.splice(0);
    // a whole new screen is many roots at once: one pass over the page is quicker then
    if (roots.length > 60) scan(); else if (roots.length) scanIn(roots);
  }, 60);
}

/* ------------------------------------------------------------ letting go of what left the page
 * The observer that rests off-screen drawings holds on to every element it watches, and each converted drawing
 * holds its Web Animations. Without letting go, every skin ever shown (each visit to the closet, the shop, a
 * profile, every wish) stayed in memory with its animations for as long as the tab was open, so the game got
 * slower the longer it was played. Nodes that were only moved are back in the page by now and are kept. */
const gone: Element[] = [];
function forget(el: Element) {
  if (watched.has(el)) { watched.delete(el); io?.unobserve(el); }
  const list = anims.get(el as SVGSVGElement);
  if (list) { for (const a of list) { try { a.cancel(); } catch { /* gone */ } } anims.delete(el as SVGSVGElement); }
}
function release() {
  for (const n of gone.splice(0)) {
    if (n.isConnected) continue;
    forget(n);
    for (const el of n.querySelectorAll('svg,[data-anim]')) forget(el);
  }
  for (const s of frozenSvg) if (!s.isConnected) frozenSvg.delete(s);
  for (const a of frozenAnims) if (!((a.effect as KeyframeEffect | null)?.target as Element | null)?.isConnected) frozenAnims.delete(a);
  for (const a of slept) if (!((a.effect as KeyframeEffect | null)?.target as Element | null)?.isConnected) slept.delete(a);
}

export function initPerf() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  smilOn = typeof Element.prototype.animate === 'function';
  try { if (localStorage.getItem('nf.smil') === 'keep') smilOn = false; } catch { /* private mode */ }
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => { for (const e of entries) setOff(e.target, !e.isIntersecting); }, { rootMargin: '80px' });
  }
  // something new on screen while asleep (a toast, a friend request, a present) wakes the page, so its
  // entrance does not sit frozen
  new MutationObserver((ms) => {
    if (sleeping && ms.some((m) => m.addedNodes.length)) wake();
    for (const m of ms) {
      for (const n of m.removedNodes) if (n instanceof Element) gone.push(n);
      for (const n of m.addedNodes) if (n instanceof Element) added.push(n);
    }
    if (added.length || gone.length) queueScan();
  }).observe(document.documentElement, { childList: true, subtree: true });
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) window.addEventListener(ev, wake, { passive: true, capture: true });
  window.addEventListener('scroll', wake, { passive: true, capture: true });
  window.addEventListener('hashchange', wake);
  setInterval(tick, 1000);
  onPrefs(applySaver);
  applySaver();
  scan();
  watchLag();
}
