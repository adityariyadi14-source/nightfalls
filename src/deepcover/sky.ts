/* Luna's sky: what each answer is called, where each thousand metres takes you, and how the moon
 * changes from case to case (red by the 7th, glitching by the 10th, cracking by the 15th, broken by the 20th). */
import type { Tier } from './engine';

/** What an answer's rise is called: no "common / rare", just light. */
export const TIER_LABEL: Record<Tier, string> = { 1: 'Redup', 2: 'Kerlip', 3: 'Pendar', 4: 'Benderang', 5: 'Purnama' };
/** The secret answer in every list. */
export const SECRET_LABEL = 'Gerhana';

/** Every thousand metres is a new stretch of sky. */
export const ZONES = [
  { from: 0, name: 'Atap Kota', icon: '🏙️' },
  { from: 1000, name: 'Lautan Awan', icon: '☁️' },
  { from: 2000, name: 'Langit Ungu', icon: '🌌' },
  { from: 3000, name: 'Tepi Antariksa', icon: '🛰️' },
  { from: 4000, name: 'Debu Bintang', icon: '✨' },
  { from: 5000, name: 'Orbit Bulan', icon: '🌘' },
  { from: 6000, name: 'Jantung Bulan', icon: '🌕' },
  { from: 7000, name: 'Di Balik Bulan', icon: '🌑' },
  { from: 8000, name: 'Sungai Bintang', icon: '🌠' },
  { from: 9000, name: 'Nebula Ngengat', icon: '🦋' },
  { from: 10000, name: 'Gerbang Galaksi', icon: '🌀' },
  { from: 11000, name: 'Lautan Hitam', icon: '🌊' },
  { from: 12000, name: 'Pulau Komet', icon: '☄️' },
  { from: 13000, name: 'Taman Supernova', icon: '💥' },
  { from: 14000, name: 'Istana Cahaya Pucat', icon: '🏛️' },
  { from: 15000, name: 'Batas Mimpi', icon: '💤' },
  { from: 16000, name: 'Ruang Gema', icon: '🔔' },
  { from: 17000, name: 'Arsip Semesta', icon: '📚' },
  { from: 18000, name: 'Tepi Semesta', icon: '🪐' },
  { from: 19000, name: 'Ruang Tanpa Nama', icon: '🕳️' },
  { from: 20000, name: 'Ujung Cerita', icon: '📜' }
];
export const zoneOf = (alt: number) => [...ZONES].reverse().find((z) => alt >= z.from)!;

// ------------------------------------------------------------------ modes
export type Mode = 'daily' | 'ascent';
/** The Ascent lengths you can pick; 0 means it never ends. */
export const ASCENT_LENGTHS = [7, 10, 15, 20, 0] as const;
export type AscentLength = (typeof ASCENT_LENGTHS)[number];
export const LENGTH_GOAL: Record<AscentLength, string> = { 7: 'Bulan Merah', 10: 'Bulan Glitch', 15: 'Bulan Hampir Retak', 20: 'Bulan Retak', 0: 'Tanpa Akhir' };

// ------------------------------------------------------------------ the moon
export interface MoonState {
  /** 0 pale → 1 blood red (cases 1-7) */
  red: number;
  /** 0 → 1: the moon glitches (cases 8-10) */
  glitch: number;
  /** 0 → 1: cracks spread (cases 11-20); 1 = split open */
  crack: number;
  /** how many times it has broken and come back (Unlimited) */
  cycle: number;
}
/** The moon after `done` cases are answered. It turns as the cases go by, whatever the answers were. */
export function moonState(done: number): MoonState {
  const cycle = done > 20 ? Math.floor((done - 1) / 20) : 0;
  const k = done > 20 ? ((done - 1) % 20) + 1 : done;
  const red = Math.min(1, k / 7);
  const glitch = k <= 7 ? 0 : Math.min(1, (k - 7) / 3);
  const crack = k <= 10 ? 0 : k <= 15 ? ((k - 10) / 5) * 0.75 : 0.75 + ((k - 15) / 5) * 0.25;
  return { red, glitch, crack, cycle };
}
