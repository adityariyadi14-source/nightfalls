import { DEEPCOVER_API } from '../../shared/config';
import type { LineId } from '../../shared/voice';
import { getPrefs } from './prefs';
import { decodeClip, leadIn, playClip, stopClip } from './audio';
import { speechSegments, wordTimes } from './speechTiming';

/* The narrator and Luna. Recordings that ship with the site (voice/<lang>/<line>.mp3) come first;
 * otherwise ElevenLabs through the game's Worker. Clips are decoded once and played through the game's
 * AudioContext (unlocked by the first tap, so phones do not block later lines). Lines queue up instead
 * of cutting each other off; if several pile up, only the newest waiting one is kept. */

let workerOff = false;
const clips = new Map<string, Promise<AudioBuffer | null>>();

export const voiceAvailable = () => typeof window !== 'undefined';
export const voiceOn = () => voiceAvailable() && getPrefs().voice !== false;

async function bytes(lang: string, id: LineId): Promise<ArrayBuffer | null> {
  try {
    const r = await fetch(`voice/${lang}/${id}.mp3`);
    const type = r.headers.get('content-type') ?? '';
    if (r.ok && /audio|octet/.test(type)) return await r.arrayBuffer();
  } catch { /* not on this site */ }
  if (!DEEPCOVER_API || workerOff) return null;
  try {
    const r = await fetch(`${DEEPCOVER_API}/tts?line=${id}&lang=${lang}&v=2`);
    if (r.status === 404) { workerOff = true; return null; }
    return r.ok ? await r.arrayBuffer() : null;
  } catch { return null; }
}

function load(id: LineId): Promise<AudioBuffer | null> {
  // the tutorial narration exists in Indonesian only: it plays in Indonesian for everyone
  const lang = id.startsWith('tut_') || getPrefs().lang !== 'en' ? 'id' : 'en';
  const key = `${lang}:${id}`;
  let p = clips.get(key);
  if (!p) {
    p = bytes(lang, id).then((b) => (b ? decodeClip(b) : null)).then((buf) => { if (!buf) clips.delete(key); return buf; });
    clips.set(key, p);
  }
  return p;
}

/** Fetch lines ahead of time so they play without a gap. */
export function preloadVoice(ids: LineId[]) { if (voiceOn()) ids.forEach((id) => void load(id)); }

let busy = false;
let waiting: LineId | null = null;
async function next() {
  if (busy || !waiting) return;
  const id = waiting;
  waiting = null;
  busy = true;
  const buf = await load(id);
  if (!buf || !voiceOn() || !playClip(buf, Math.min(1, Math.max(0.2, (getPrefs().volume ?? 0.6) * 1.3)), () => { busy = false; void next(); })) { busy = false; void next(); }
}

/** Speak a line after the one playing now (if any). */
export function say(id: LineId) {
  if (!voiceOn()) return;
  waiting = id;
  void next();
}

/** Play one line now (the tutorial video): resolves with its length in seconds, or 0 when there is no recording. */
export async function playLine(id: LineId): Promise<number> {
  if (!voiceOn()) return 0;
  const buf = await load(id);
  if (!buf) return 0;
  stopClip();
  return playClip(buf, Math.min(1, Math.max(0.2, (getPrefs().volume ?? 0.6) * 1.3)), () => {}) ? buf.duration : 0;
}
export { stopClip as stopLine };

/** Play one line now and say when each word of `text` is spoken (seconds from now), read from the recording itself. */
export async function playLineTimed(id: LineId, text: string, alive: () => boolean = () => true): Promise<{ secs: number; times: number[] | null }> {
  if (!voiceOn()) return { secs: 0, times: null };
  const buf = await load(id);
  // the tutorial may have closed while the line was loading: then it must not start (it would talk over the game)
  if (!buf || !alive()) return { secs: 0, times: null };
  let times: number[] | null = null;
  try {
    const lead = leadIn(buf);
    times = wordTimes(text, speechSegments(buf.getChannelData(0), buf.sampleRate, lead), buf.duration - lead);
  } catch { times = null; }
  stopClip();
  const ok = playClip(buf, Math.min(1, Math.max(0.2, (getPrefs().volume ?? 0.6) * 1.3)), () => {});
  return ok ? { secs: buf.duration, times } : { secs: 0, times: null };
}
