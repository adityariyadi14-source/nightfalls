import { getPrefs, setPrefs } from './prefs';
import { BANNERS, FRAMES, bannerOpen, countedOwned, isEventTier, itemById, wallet } from './cosmetics';
import type { Prefs } from './prefs';
import { boostXp } from './shop';
import { passGame, passTrack } from './pass';
import { profilerTotals } from '../profiler/store';
import { BOARD_SETS, WALL_SETS } from './boardSkins';
import { cipherStats } from './cipherStats';

/* Everything that pays out for playing: a 7-day login streak, three daily missions, and achievements.
   Stats are counted once per finished game (the game id guards against double counting). */

export interface Stats {
  games: number;
  wins: number;
  mafiaGames: number;
  ucGames: number;
  onlineGames: number;
  mafiaTeamWins: number;
  townWins: number;
  ucCivilianWins: number;
  ucInfiltratorWins: number;
  mrWhiteGuesses: number;
  roles: string[];
  bestStreak: number;
}

export interface GameInfo {
  game: 'mafia' | 'uc' | 'cc' | 'sk';
  won: boolean;
  role?: string | null;
  team?: string | null;
  online?: boolean;
}

/** ms is Moonstone, the premium currency */
export interface Reward { coins?: number; std?: number; enh?: number; ms?: number }

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export function stats(): Stats {
  const s = getPrefs().stats ?? {};
  return { games: 0, wins: 0, mafiaGames: 0, ucGames: 0, onlineGames: 0, mafiaTeamWins: 0, townWins: 0, ucCivilianWins: 0, ucInfiltratorWins: 0, mrWhiteGuesses: 0, roles: [], bestStreak: 0, ...s } as Stats;
}

/** Daily counters reset when the date changes. */
function daily() {
  const d = getPrefs().daily;
  if (!d || d.date !== today()) return { date: today(), counts: {} as Record<string, number>, claimed: [] as string[], bonus: false };
  return { date: d.date, counts: d.counts ?? {}, claimed: d.claimed ?? [], bonus: !!d.bonus };
}

function bump(keys: string[], n = 1) {
  const d = daily();
  const counts = { ...d.counts };
  for (const k of keys) counts[k] = (counts[k] ?? 0) + n;
  setPrefs({ daily: { ...d, counts } });
  bumpWeek(keys, n);
}

/** Called once per finished game (from rewardGame). */
export function recordGame(info: GameInfo) {
  const s = stats();
  const mafiaTeam = info.game === 'mafia' && info.team === 'mafia';
  const ucCiv = info.game === 'uc' && info.role === 'civilian';
  const next: Stats = {
    ...s,
    games: s.games + 1,
    wins: s.wins + (info.won ? 1 : 0),
    mafiaGames: s.mafiaGames + (info.game === 'mafia' ? 1 : 0),
    ucGames: s.ucGames + (info.game === 'uc' ? 1 : 0),
    onlineGames: s.onlineGames + (info.online ? 1 : 0),
    mafiaTeamWins: s.mafiaTeamWins + (info.won && mafiaTeam ? 1 : 0),
    townWins: s.townWins + (info.won && info.game === 'mafia' && info.team === 'town' ? 1 : 0),
    ucCivilianWins: s.ucCivilianWins + (info.won && ucCiv ? 1 : 0),
    ucInfiltratorWins: s.ucInfiltratorWins + (info.won && info.game === 'uc' && !ucCiv ? 1 : 0),
    mrWhiteGuesses: s.mrWhiteGuesses + (info.won && info.game === 'uc' && info.team === 'blank' ? 1 : 0),
    roles: info.game === 'mafia' && info.role && !s.roles.includes(info.role) ? [...s.roles, info.role] : s.roles
  };
  setPrefs({ stats: next as unknown as Record<string, unknown> });
  passGame({ won: !!info.won, game: info.game, online: info.online });
  boostXp(XP_EACH.game + (info.won ? XP_EACH.win : 0));
  const keys = ['play', info.game === 'mafia' ? 'playMafia' : 'playUc'];
  if (info.won) keys.push('win');
  if (info.online) keys.push('online');
  if (info.won && mafiaTeam) keys.push('winMafiaTeam');
  if (info.won && info.game === 'mafia' && info.team === 'town') keys.push('winTown');
  if (info.won && ucCiv) keys.push('winUcCivilian');
  bump(keys);
}

/** Called after every wish. */
export function recordWishes(n: number) {
  bump(['wish'], n);
  passTrack('wish', n);
}

export function grant(r: Reward) {
  const w = wallet();
  setPrefs({ coins: w.coins + (r.coins ?? 0), stdFates: w.stdFates + (r.std ?? 0), fates: w.fates + (r.enh ?? 0), ...(r.ms ? { moonstones: w.moonstones + r.ms } : {}) });
}

// ------------------------------------------------------------------ streak
/** Seven days in a row; miss one and it starts again. Day 7 pays a Fate. */
export const STREAK: Reward[] = [{ coins: 80 }, { coins: 100 }, { coins: 120 }, { coins: 140 }, { coins: 160 }, { coins: 200 }, { coins: 200, std: 1, ms: 10 }];

export function streakState() {
  const s = getPrefs().streak ?? { last: '', day: 0 };
  const t = today();
  const claimedToday = s.last === t;
  const continues = s.last && dayDiff(s.last, t) === 1;
  // the day you would claim next (1..7)
  const next = claimedToday ? s.day : continues ? (s.day % 7) + 1 : 1;
  return { day: s.day, claimedToday, next, broken: !!s.last && !claimedToday && !continues };
}

export function claimStreak(): Reward | null {
  const st = streakState();
  if (st.claimedToday) return null;
  const r = STREAK[st.next - 1];
  grant(r);
  setPrefs({ streak: { last: today(), day: st.next }, lastDaily: today() });
  bumpWeek(['login']);
  const s = stats();
  if (st.next > s.bestStreak) setPrefs({ stats: { ...s, bestStreak: st.next } as unknown as Record<string, unknown> });
  return r;
}

// ---------------------------------------------------------------- missions
export interface Mission { id: string; text: string; key: string; goal: number; reward: Reward }

const MISSION_POOL: Mission[] = [
  { id: 'play3', text: 'Finish 3 games', key: 'play', goal: 3, reward: { coins: 60 } },
  { id: 'play5', text: 'Finish 5 games', key: 'play', goal: 5, reward: { coins: 90 } },
  { id: 'win1', text: 'Win a game', key: 'win', goal: 1, reward: { coins: 50 } },
  { id: 'win2', text: 'Win 2 games', key: 'win', goal: 2, reward: { coins: 80 } },
  { id: 'mafia1', text: 'Play a game of Mafia', key: 'playMafia', goal: 1, reward: { coins: 40 } },
  { id: 'uc1', text: 'Play a game of Undercover', key: 'playUc', goal: 1, reward: { coins: 40 } },
  { id: 'uc2', text: 'Play 2 games of Undercover', key: 'playUc', goal: 2, reward: { coins: 60 } },
  { id: 'online1', text: 'Finish a game in an online room', key: 'online', goal: 1, reward: { coins: 60 } },
  { id: 'mafiawin', text: 'Win on the Mafia team', key: 'winMafiaTeam', goal: 1, reward: { coins: 90 } },
  { id: 'townwin', text: 'Win with the Town', key: 'winTown', goal: 1, reward: { coins: 60 } },
  { id: 'civwin', text: 'Win as a Civilian in Undercover', key: 'winUcCivilian', goal: 1, reward: { coins: 60 } },
  { id: 'wish1', text: 'Make a wish', key: 'wish', goal: 1, reward: { coins: 40 } },
  { id: 'wish10', text: 'Make 10 wishes', key: 'wish', goal: 10, reward: { coins: 100 } }
];
export const ALL_MISSIONS_BONUS: Reward = { std: 1 };

/** Three missions a day, the same for everyone on that date. */
export function todaysMissions(): Mission[] {
  let h = 0;
  for (const ch of today()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pool = [...MISSION_POOL];
  const out: Mission[] = [];
  while (out.length < 3 && pool.length) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const m = pool.splice(h % pool.length, 1)[0];
    // never two missions counting the same thing
    if (!out.some((o) => o.key === m.key)) out.push(m);
  }
  return out;
}

export function missionState(m: Mission) {
  const d = daily();
  const n = Math.min(m.goal, d.counts[m.key] ?? 0);
  return { n, done: n >= m.goal, claimed: d.claimed.includes(m.id) };
}

export function claimMission(m: Mission): Reward | null {
  const st = missionState(m);
  if (!st.done || st.claimed) return null;
  const d = daily();
  grant(m.reward);
  setPrefs({ daily: { ...d, claimed: [...d.claimed, m.id] } });
  bumpWeek(['mission']);
  return m.reward;
}

export function allMissionsState() {
  const ms = todaysMissions();
  const d = daily();
  return { ready: ms.every((m) => d.claimed.includes(m.id)), claimed: d.bonus };
}

export function claimAllMissionsBonus(): Reward | null {
  const st = allMissionsState();
  if (!st.ready || st.claimed) return null;
  grant(ALL_MISSIONS_BONUS);
  setPrefs({ daily: { ...daily(), bonus: true } });
  return ALL_MISSIONS_BONUS;
}

// ---------------------------------------------------------- weekly challenge
/** Three bigger goals a week, counted from Monday 00:00 (the player's own clock) and the same for everyone that week. */
const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** The Monday this week started on. */
export function weekKey(now = new Date()) {
  const back = (now.getDay() + 6) % 7;
  return dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back));
}
/** Days left this week, today included (7 on a Monday, 1 on a Sunday). */
export const weekDaysLeft = (now = new Date()) => 7 - ((now.getDay() + 6) % 7);

function weekly() {
  const w = getPrefs().weekly;
  if (!w || w.week !== weekKey()) return { week: weekKey(), counts: {} as Record<string, number>, claimed: [] as string[], bonus: false };
  return { week: w.week, counts: w.counts ?? {}, claimed: w.claimed ?? [], bonus: !!w.bonus };
}
function bumpWeek(keys: string[], n = 1) {
  const w = weekly();
  const counts = { ...w.counts };
  for (const k of keys) counts[k] = (counts[k] ?? 0) + n;
  setPrefs({ weekly: { ...w, counts } });
}

const WEEKLY_POOL: Mission[] = [
  { id: 'w-play15', text: 'Finish 15 games', key: 'play', goal: 15, reward: { coins: 300 } },
  { id: 'w-play25', text: 'Finish 25 games', key: 'play', goal: 25, reward: { coins: 450, std: 1, ms: 20 } },
  { id: 'w-win8', text: 'Win 8 games', key: 'win', goal: 8, reward: { coins: 350 } },
  { id: 'w-mafia8', text: 'Play 8 games of Mafia', key: 'playMafia', goal: 8, reward: { coins: 250 } },
  { id: 'w-uc8', text: 'Play 8 games of Undercover', key: 'playUc', goal: 8, reward: { coins: 250 } },
  { id: 'w-online5', text: 'Finish 5 games in online rooms', key: 'online', goal: 5, reward: { coins: 300 } },
  { id: 'w-don3', text: 'Win 3 times on the Mafia team', key: 'winMafiaTeam', goal: 3, reward: { coins: 350 } },
  { id: 'w-town4', text: 'Win 4 times with the Town', key: 'winTown', goal: 4, reward: { coins: 300 } },
  { id: 'w-civ4', text: 'Win 4 times as a Civilian in Undercover', key: 'winUcCivilian', goal: 4, reward: { coins: 300 } },
  { id: 'w-wish30', text: 'Make 30 wishes', key: 'wish', goal: 30, reward: { coins: 300 } },
  { id: 'w-missions9', text: 'Finish 9 daily missions', key: 'mission', goal: 9, reward: { coins: 400, ms: 20 } },
  { id: 'w-login5', text: 'Claim the login bonus on 5 days', key: 'login', goal: 5, reward: { coins: 300 } }
];
export const WEEKLY_BONUS: Reward = { enh: 1 };

/** This week's three challenges. */
export function weeksChallenges(now = new Date()): Mission[] {
  let h = 7;
  for (const ch of `week:${weekKey(now)}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pool = [...WEEKLY_POOL];
  const out: Mission[] = [];
  while (out.length < 3 && pool.length) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const m = pool.splice(h % pool.length, 1)[0];
    if (!out.some((o) => o.key === m.key)) out.push(m);
  }
  return out;
}

export function weeklyState(m: Mission) {
  const w = weekly();
  const n = Math.min(m.goal, w.counts[m.key] ?? 0);
  return { n, done: n >= m.goal, claimed: w.claimed.includes(m.id) };
}

export function claimWeekly(m: Mission): Reward | null {
  const st = weeklyState(m);
  if (!st.done || st.claimed) return null;
  const w = weekly();
  grant(m.reward);
  setPrefs({ weekly: { ...w, claimed: [...w.claimed, m.id] } });
  return m.reward;
}

export function weeklyBonusState() {
  const w = weekly();
  return { ready: weeksChallenges().every((m) => w.claimed.includes(m.id)), claimed: w.bonus };
}

export function claimWeeklyBonus(): Reward | null {
  const st = weeklyBonusState();
  if (!st.ready || st.claimed) return null;
  grant(WEEKLY_BONUS);
  setPrefs({ weekly: { ...weekly(), bonus: true } });
  return WEEKLY_BONUS;
}

// ------------------------------------------------------------ achievements
export interface Achievement { id: string; name: string; text: string; icon: string; goal: number; value: () => number; reward: Reward }

// event skins (Special, Eternal, Celestial) are not counted in achievements
const ownedOf = (rarity: string) => countedOwned().filter((id) => FRAMES.find((f) => f.id === id)?.rarity === rarity).length;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', name: 'First case', text: 'Finish your first game', icon: 'flag', goal: 1, value: () => stats().games, reward: { coins: 100 } },
  { id: 'games25', name: 'Regular', text: 'Finish 25 games', icon: 'clock', goal: 25, value: () => stats().games, reward: { coins: 300 } },
  { id: 'games100', name: 'Veteran', text: 'Finish 100 games', icon: 'crown', goal: 100, value: () => stats().games, reward: { coins: 500, enh: 1, ms: 50 } },
  { id: 'wins10', name: 'Winner', text: 'Win 10 games', icon: 'check', goal: 10, value: () => stats().wins, reward: { coins: 300 } },
  { id: 'wins50', name: 'Champion', text: 'Win 50 games', icon: 'crown', goal: 50, value: () => stats().wins, reward: { std: 2, ms: 50 } },
  { id: 'don', name: 'The Don', text: 'Win 5 times on the Mafia team', icon: 'mafia', goal: 5, value: () => stats().mafiaTeamWins, reward: { coins: 300 } },
  { id: 'hero', name: 'Town hero', text: 'Win 10 times with the Town', icon: 'detective', goal: 10, value: () => stats().townWins, reward: { coins: 300 } },
  { id: 'roles10', name: 'Many faces', text: 'Play 10 different Mafia roles', icon: 'eye', goal: 10, value: () => stats().roles.length, reward: { coins: 400 } },
  { id: 'sharp', name: 'Sharp eye', text: 'Win 10 times as a Civilian in Undercover', icon: 'eye', goal: 10, value: () => stats().ucCivilianWins, reward: { coins: 300 } },
  { id: 'agent', name: 'Deep cover', text: 'Win 5 times as Undercover or Mr. White', icon: 'lock', goal: 5, value: () => stats().ucInfiltratorWins, reward: { coins: 300 } },
  { id: 'white', name: 'Mr. White’s gambit', text: 'Guess the civilians’ word as Mr. White', icon: 'key', goal: 1, value: () => stats().mrWhiteGuesses, reward: { std: 1 } },
  { id: 'online10', name: 'Night owl', text: 'Finish 10 games in online rooms', icon: 'globe', goal: 10, value: () => stats().onlineGames, reward: { coins: 300 } },
  { id: 'streak7', name: 'Devoted', text: 'Claim the login bonus 7 days in a row', icon: 'sun', goal: 7, value: () => stats().bestStreak, reward: { std: 1 } },
  { id: 'wishes50', name: 'Stargazer', text: 'Make 50 wishes', icon: 'moon', goal: 50, value: () => wallet().pulls, reward: { coins: 300 } },
  { id: 'frames10', name: 'Collector', text: 'Own 10 frames', icon: 'photo', goal: 10, value: () => countedOwned().length, reward: { coins: 300 } },
  { id: 'legend', name: 'Legend', text: 'Get a Legendary frame', icon: 'crown', goal: 1, value: () => ownedOf('legendary'), reward: { coins: 200 } },
  { id: 'myth', name: 'Myth', text: 'Get a Mythical frame', icon: 'bolt', goal: 1, value: () => ownedOf('mythical'), reward: { coins: 500, ms: 30 } },
  // more games
  { id: 'games250', name: 'Night after night', text: 'Finish 250 games', icon: 'moon', goal: 250, value: () => stats().games, reward: { coins: 1000, enh: 2, ms: 100 } },
  { id: 'wins100', name: 'Unstoppable', text: 'Win 100 games', icon: 'crown', goal: 100, value: () => stats().wins, reward: { coins: 800, enh: 1, ms: 80 } },
  { id: 'mafia25', name: 'Made man', text: 'Play 25 games of Mafia', icon: 'godfather', goal: 25, value: () => stats().mafiaGames, reward: { coins: 400 } },
  { id: 'mafia100', name: 'Family business', text: 'Play 100 games of Mafia', icon: 'mafia', goal: 100, value: () => stats().mafiaGames, reward: { coins: 800, std: 2 } },
  { id: 'don20', name: 'The Godfather', text: 'Win 20 times on the Mafia team', icon: 'godfather', goal: 20, value: () => stats().mafiaTeamWins, reward: { coins: 600, enh: 1 } },
  { id: 'hero40', name: 'Pillar of the town', text: 'Win 40 times with the Town', icon: 'mayor', goal: 40, value: () => stats().townWins, reward: { coins: 600, enh: 1 } },
  { id: 'roles20', name: 'Thousand faces', text: 'Play 20 different Mafia roles', icon: 'shapeshifter', goal: 20, value: () => stats().roles.length, reward: { coins: 600, std: 1 } },
  { id: 'uc25', name: 'Word on the street', text: 'Play 25 games of Undercover', icon: 'eye', goal: 25, value: () => stats().ucGames, reward: { coins: 400 } },
  { id: 'uc100', name: 'Master of disguise', text: 'Play 100 games of Undercover', icon: 'spy', goal: 100, value: () => stats().ucGames, reward: { coins: 800, std: 2 } },
  { id: 'white3', name: 'Blank stare', text: 'Guess the civilians’ word 3 times as Mr. White', icon: 'key', goal: 3, value: () => stats().mrWhiteGuesses, reward: { coins: 500 } },
  { id: 'online50', name: 'Life of the party', text: 'Finish 50 games in online rooms', icon: 'globe', goal: 50, value: () => stats().onlineGames, reward: { coins: 600, enh: 1 } },
  // Deep Cover, Case of the Day
  { id: 'dc1k', name: 'Above the rooftops', text: 'Fly Luna 1,000 m in Deep Cover', icon: 'moon', goal: 1000, value: () => getPrefs().deepcover?.best ?? 0, reward: { coins: 300 } },
  { id: 'dc5k', name: 'Into the clouds', text: 'Fly Luna 5,000 m in Deep Cover', icon: 'moon', goal: 5000, value: () => getPrefs().deepcover?.best ?? 0, reward: { coins: 600 } },
  { id: 'dc15k', name: 'Touch the moon', text: 'Fly Luna 15,000 m in Deep Cover', icon: 'moon', goal: 15000, value: () => getPrefs().deepcover?.best ?? 0, reward: { coins: 1000, enh: 1 } },
  { id: 'dcdays7', name: 'Moth to a flame', text: 'Play the Deep Cover daily on 7 days', icon: 'sun', goal: 7, value: () => Object.keys(getPrefs().deepcover?.daily ?? {}).length, reward: { coins: 400 } },
  { id: 'dcdays30', name: 'Every night', text: 'Play the Deep Cover daily on 30 days', icon: 'sun', goal: 30, value: () => Object.keys(getPrefs().deepcover?.daily ?? {}).length, reward: { coins: 1000, enh: 1 } },
  { id: 'cases5', name: 'Junior detective', text: 'Solve 5 daily cases in Case of the Day', icon: 'detective', goal: 5, value: () => Object.keys(getPrefs().cases?.daily ?? {}).length, reward: { coins: 300 } },
  { id: 'cases30', name: 'Inspector', text: 'Solve 30 daily cases in Case of the Day', icon: 'detective', goal: 30, value: () => Object.keys(getPrefs().cases?.daily ?? {}).length, reward: { coins: 800, std: 1 } },
  { id: 'stars18', name: 'Case closed', text: 'Earn 18 stars in the Case of the Day story', icon: 'book', goal: 18, value: () => Object.values(getPrefs().cases?.story ?? {}).reduce((a, n) => a + n, 0), reward: { coins: 600 } },
  // Profiler, the daily case
  { id: 'pf1', name: 'First profile', text: 'Solve your first Profiler daily case', icon: 'eye', goal: 1, value: () => profilerTotals().solved, reward: { coins: 200 } },
  { id: 'pfperfect', name: 'Clean read', text: 'Earn 5 stars on a Profiler daily case', icon: 'crown', goal: 1, value: () => profilerTotals().perfect, reward: { coins: 400 } },
  { id: 'pfdays7', name: 'Case file', text: 'Play the Profiler daily on 7 days', icon: 'book', goal: 7, value: () => profilerTotals().days, reward: { coins: 400 } },
  { id: 'pfstars50', name: 'Star profiler', text: 'Earn 50 stars in Profiler daily cases', icon: 'moon', goal: 50, value: () => profilerTotals().stars, reward: { coins: 600, std: 1 } },
  { id: 'pfperfect10', name: 'Mind reader', text: 'Earn 5 stars on 10 Profiler daily cases', icon: 'bolt', goal: 10, value: () => profilerTotals().perfect, reward: { coins: 800, enh: 1 } },
  { id: 'pfdays30', name: 'Criminal psychologist', text: 'Play the Profiler daily on 30 days', icon: 'detective', goal: 30, value: () => profilerTotals().days, reward: { coins: 1000, enh: 1 } },
  // collecting
  { id: 'wishes200', name: 'Wish upon a star', text: 'Make 200 wishes', icon: 'moon', goal: 200, value: () => wallet().pulls, reward: { coins: 600, enh: 1 } },
  { id: 'wishes500', name: 'Starfall', text: 'Make 500 wishes', icon: 'bolt', goal: 500, value: () => wallet().pulls, reward: { coins: 1000, enh: 2, ms: 60 } },
  { id: 'items30', name: 'Wardrobe', text: 'Own 30 skins', icon: 'photo', goal: 30, value: () => countedOwned().length, reward: { coins: 500 } },
  { id: 'items60', name: 'Museum', text: 'Own 60 skins', icon: 'photo', goal: 60, value: () => countedOwned().length, reward: { coins: 1000, std: 2 } },
  { id: 'legend5', name: 'Legendary hoard', text: 'Own 5 Legendary skins', icon: 'crown', goal: 5, value: () => ownedOf('legendary'), reward: { coins: 600 } },
  { id: 'myth3', name: 'Living myth', text: 'Own 3 Mythical skins', icon: 'bolt', goal: 3, value: () => ownedOf('mythical'), reward: { coins: 1000, enh: 1 } },
  { id: 'cons1', name: 'First star', text: 'Light a constellation on any skin', icon: 'moon', goal: 1, value: () => Math.max(0, ...Object.values(getPrefs().cons ?? {})), reward: { coins: 300 } },
  { id: 'cons6', name: 'Full sky', text: 'Raise a skin to constellation C6', icon: 'crown', goal: 6, value: () => Math.max(0, ...Object.values(getPrefs().cons ?? {})), reward: { coins: 1500, enh: 2 } },
  { id: 'silent', name: 'All is calm', text: 'Collect the whole Silent Night set', icon: 'sun', goal: 7, value: () => ['xmas-wreath', 'card-xmas', 'pol-xmas', 'cc-xmas', 'sk-xmas', 'cf-xmas', 'moth-xmas'].filter((id) => wallet().owned.includes(id)).length, reward: { coins: 1225, enh: 2 } },
  // Christmas and friends
  { id: 'advent10', name: 'Door to door', text: 'Open 10 advent calendar doors', icon: 'door', goal: 10, value: () => getPrefs().xmas?.advent.length ?? 0, reward: { coins: 500 } },
  { id: 'advent25', name: 'Christmas morning', text: 'Open all 25 advent calendar doors', icon: 'door', goal: 25, value: () => getPrefs().xmas?.advent.length ?? 0, reward: { coins: 2512, enh: 3 } },
  { id: 'friends5', name: 'Good company', text: 'Add 5 friends', icon: 'citizen', goal: 5, value: () => getPrefs().friends?.length ?? 0, reward: { coins: 400 } },
  { id: 'met20', name: 'Social butterfly', text: 'Play with 20 different people', icon: 'globe', goal: 20, value: () => getPrefs().recent?.length ?? 0, reward: { coins: 500 } },
  // Night Cipher
  { id: 'nc1', name: 'First word in blood', text: 'Finish your first Night Cipher round', icon: 'key', goal: 1, value: () => cipherStats().plays + cipherStats().room, reward: { coins: 200 } },
  { id: 'nc25', name: 'Night reader', text: 'Finish 25 Night Cipher rounds', icon: 'book', goal: 25, value: () => cipherStats().plays + cipherStats().room, reward: { coins: 400 } },
  { id: 'ncwords', name: 'Blood lexicon', text: 'Find 500 words in Night Cipher', icon: 'eye', goal: 500, value: () => cipherStats().words, reward: { coins: 600, std: 1 } },
  { id: 'ncbest', name: 'Wall breaker', text: 'Score 5,000 points in one Night Cipher round', icon: 'bolt', goal: 5000, value: () => cipherStats().best, reward: { coins: 600 } },
  { id: 'ncdays7', name: 'Seven seals', text: 'Play the Night Cipher daily on 7 days', icon: 'sun', goal: 7, value: () => cipherStats().days, reward: { coins: 400 } },
  { id: 'ncdays30', name: 'Keeper of the wall', text: 'Play the Night Cipher daily on 30 days', icon: 'moon', goal: 30, value: () => cipherStats().days, reward: { coins: 1000, enh: 1 } },
  { id: 'ncroom10', name: 'Circle of candles', text: 'Finish 10 Night Cipher rounds in rooms', icon: 'globe', goal: 10, value: () => cipherStats().room, reward: { coins: 400 } },
  { id: 'ncwins5', name: 'Last one standing', text: 'Win 5 Night Cipher rounds in rooms', icon: 'crown', goal: 5, value: () => cipherStats().roomWins, reward: { coins: 600, enh: 1 } },
  { id: 'ncscare', name: 'Still breathing', text: 'Live through 10 jumpscares in Jumpscare mode', icon: 'lock', goal: 10, value: () => cipherStats().scares, reward: { coins: 300 } },
  { id: 'ncsets5', name: 'Stonemason', text: 'Own 5 Night Cipher board sets', icon: 'photo', goal: 5, value: () => BOARD_SETS.filter((f) => wallet().owned.includes(f.id)).length, reward: { coins: 500 } },
  { id: 'ncwall', name: 'The whole wall', text: 'Own every board set from the Blood Wall', icon: 'crown', goal: WALL_SETS.length, value: () => WALL_SETS.filter((f) => wallet().owned.includes(f.id)).length, reward: { coins: 1500, enh: 2 } },
  { id: 'streak30', name: 'Never miss a night', text: 'Claim the login bonus 30 days in a row', icon: 'sun', goal: 30, value: () => stats().bestStreak, reward: { coins: 1500, enh: 2 } }
];

export function achState(a: Achievement) {
  const v = Math.min(a.goal, a.value());
  return { v, done: v >= a.goal, claimed: (getPrefs().achClaimed ?? []).includes(a.id) };
}

export function claimAchievement(a: Achievement): Reward | null {
  const st = achState(a);
  if (!st.done || st.claimed) return null;
  grant(a.reward);
  setPrefs({ achClaimed: [...(getPrefs().achClaimed ?? []), a.id] });
  return a.reward;
}

// ------------------------------------------------------------------ levels
/** The player's level: grows with games, wins, achievements and the collection. */
export const XP_EACH = { game: 10, win: 6, ach: 25, skin: 3 };
/** XP needed to reach a level: 12·(L−1)². */
export const xpFor = (lv: number) => 12 * (lv - 1) * (lv - 1);
export const MAX_LEVEL = 99;
export function playerXp(p: Prefs = getPrefs()) {
  const s = stats();
  const ach = ACHIEVEMENTS.filter((a) => (p.achClaimed ?? []).includes(a.id)).length;
  const skins = wallet().owned.length;
  const parts = { game: s.games * XP_EACH.game, win: s.wins * XP_EACH.win, ach: ach * XP_EACH.ach, skin: skins * XP_EACH.skin, bonus: p.boosts?.bonusXp ?? 0 };
  const xp = parts.game + parts.win + parts.ach + parts.skin + parts.bonus;
  const level = Math.min(MAX_LEVEL, Math.floor(Math.sqrt(xp / 12)) + 1);
  return { xp, level, from: xpFor(level), to: level >= MAX_LEVEL ? xpFor(MAX_LEVEL) : xpFor(level + 1), parts };
}
export function playerLevel(p: Prefs = getPrefs()) { return playerXp(p).level; }

// -------------------------------------------------------------- milestones
/** A reward for reaching a level, taken once. */
export interface LevelMilestone { id: string; level: number; reward: Reward }
export const LEVEL_MILESTONES: LevelMilestone[] = ([
  [5, { coins: 200 }], [10, { coins: 400, std: 1 }], [15, { coins: 500, std: 1 }], [20, { coins: 600, enh: 1 }],
  [25, { coins: 800, std: 2 }], [30, { coins: 1000, enh: 1 }], [40, { coins: 1200, enh: 2 }], [50, { coins: 1500, enh: 2, ms: 60 }],
  [60, { coins: 2000, enh: 2 }], [75, { coins: 2500, enh: 3 }], [99, { coins: 5000, enh: 5, ms: 300 }]
] as [number, Reward][]).map(([level, reward]) => ({ id: `lv${level}`, level, reward }));

const mileClaimed = () => getPrefs().mileClaimed ?? [];

export function levelMilestoneState(m: LevelMilestone) {
  const done = playerLevel() >= m.level;
  return { done, claimed: mileClaimed().includes(m.id) };
}
export function claimLevelMilestone(m: LevelMilestone): Reward | null {
  const st = levelMilestoneState(m);
  if (!st.done || st.claimed) return null;
  grant(m.reward);
  setPrefs({ mileClaimed: [...mileClaimed(), m.id] });
  return m.reward;
}
/** The next level that pays, if any is left. */
export function nextLevelMilestone(): LevelMilestone | undefined {
  const lv = playerLevel();
  return LEVEL_MILESTONES.find((m) => m.level > lv);
}

/** A whole banner set collected: every featured skin of a banner (event skins never count). The Silent Night set has
 *  its own achievement, so it is not here. */
export interface CollectionSet { id: string; banner: string; name: string; items: string[]; reward: Reward }
export function collectionSets(): CollectionSet[] {
  return BANNERS.filter((b) => b.id !== 'xmas').map((b) => {
    const items = b.featured.filter((id) => { const d = itemById(id); return !!d && !isEventTier(d.rarity); });
    // a limited set pays an Enhanced Fate, a standing one a Standard Fate; bigger sets pay more Stardust
    const reward: Reward = b.endsAt ? { coins: 100 * items.length, enh: items.length >= 8 ? 2 : 1 } : { coins: 100 * items.length, std: 1 };
    return { id: `set-${b.id}`, banner: b.id, name: b.name, items, reward };
  }).filter((s) => s.items.length >= 2);
}
export function collectionState(s: CollectionSet) {
  const owned = wallet().owned;
  const have = s.items.filter((id) => owned.includes(id)).length;
  return { have, done: have >= s.items.length, claimed: mileClaimed().includes(s.id) };
}
/** Sets worth showing: a banner that has opened, and either still runs or left you something of its set. */
export function shownCollectionSets(now = Date.now()): CollectionSet[] {
  return collectionSets().filter((s) => {
    const b = BANNERS.find((x) => x.id === s.banner)!;
    if (b.startsAt && now < b.startsAt) return false;
    return bannerOpen(b, now) || collectionState(s).have > 0;
  });
}
export function claimCollection(s: CollectionSet): Reward | null {
  const st = collectionState(s);
  if (!st.done || st.claimed) return null;
  grant(s.reward);
  setPrefs({ mileClaimed: [...mileClaimed(), s.id] });
  return s.reward;
}

/** Rewards waiting in each tab of the Rewards page. */
export function claimableBy() {
  let daily = streakState().claimedToday ? 0 : 1;
  for (const m of todaysMissions()) { const s = missionState(m); if (s.done && !s.claimed) daily++; }
  const all = allMissionsState();
  if (all.ready && !all.claimed) daily++;
  let week = 0;
  for (const m of weeksChallenges()) { const s = weeklyState(m); if (s.done && !s.claimed) week++; }
  const wb = weeklyBonusState();
  if (wb.ready && !wb.claimed) week++;
  let mile = 0;
  for (const m of LEVEL_MILESTONES) { const s = levelMilestoneState(m); if (s.done && !s.claimed) mile++; }
  for (const c of collectionSets()) { const s = collectionState(c); if (s.done && !s.claimed) mile++; }
  let ach = 0;
  for (const a of ACHIEVEMENTS) { const s = achState(a); if (s.done && !s.claimed) ach++; }
  return { daily, weekly: week, milestones: mile, ach };
}

/** How many rewards are waiting: drives the red dots. */
export function claimable(): number {
  const c = claimableBy();
  return c.daily + c.weekly + c.milestones + c.ach;
}
