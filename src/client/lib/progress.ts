import { getPrefs, setPrefs } from './prefs';
import { FRAMES, wallet } from './cosmetics';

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

export interface Reward { coins?: number; std?: number; enh?: number }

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

function bump(keys: string[]) {
  const d = daily();
  const counts = { ...d.counts };
  for (const k of keys) counts[k] = (counts[k] ?? 0) + 1;
  setPrefs({ daily: { ...d, counts } });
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
  const d = daily();
  setPrefs({ daily: { ...d, counts: { ...d.counts, wish: (d.counts.wish ?? 0) + n } } });
}

export function grant(r: Reward) {
  const w = wallet();
  setPrefs({ coins: w.coins + (r.coins ?? 0), stdFates: w.stdFates + (r.std ?? 0), fates: w.fates + (r.enh ?? 0) });
}

// ------------------------------------------------------------------ streak
/** Seven days in a row; miss one and it starts again. Day 7 pays a Fate. */
export const STREAK: Reward[] = [{ coins: 80 }, { coins: 100 }, { coins: 120 }, { coins: 140 }, { coins: 160 }, { coins: 200 }, { coins: 200, std: 1 }];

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

// ------------------------------------------------------------ achievements
export interface Achievement { id: string; name: string; text: string; icon: string; goal: number; value: () => number; reward: Reward }

const ownedOf = (rarity: string) => wallet().owned.filter((id) => FRAMES.find((f) => f.id === id)?.rarity === rarity).length;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', name: 'First case', text: 'Finish your first game', icon: 'flag', goal: 1, value: () => stats().games, reward: { coins: 100 } },
  { id: 'games25', name: 'Regular', text: 'Finish 25 games', icon: 'clock', goal: 25, value: () => stats().games, reward: { coins: 300 } },
  { id: 'games100', name: 'Veteran', text: 'Finish 100 games', icon: 'crown', goal: 100, value: () => stats().games, reward: { coins: 500, enh: 1 } },
  { id: 'wins10', name: 'Winner', text: 'Win 10 games', icon: 'check', goal: 10, value: () => stats().wins, reward: { coins: 300 } },
  { id: 'wins50', name: 'Champion', text: 'Win 50 games', icon: 'crown', goal: 50, value: () => stats().wins, reward: { std: 2 } },
  { id: 'don', name: 'The Don', text: 'Win 5 times on the Mafia team', icon: 'mafia', goal: 5, value: () => stats().mafiaTeamWins, reward: { coins: 300 } },
  { id: 'hero', name: 'Town hero', text: 'Win 10 times with the Town', icon: 'detective', goal: 10, value: () => stats().townWins, reward: { coins: 300 } },
  { id: 'roles10', name: 'Many faces', text: 'Play 10 different Mafia roles', icon: 'eye', goal: 10, value: () => stats().roles.length, reward: { coins: 400 } },
  { id: 'sharp', name: 'Sharp eye', text: 'Win 10 times as a Civilian in Undercover', icon: 'eye', goal: 10, value: () => stats().ucCivilianWins, reward: { coins: 300 } },
  { id: 'agent', name: 'Deep cover', text: 'Win 5 times as Undercover or Mr. White', icon: 'lock', goal: 5, value: () => stats().ucInfiltratorWins, reward: { coins: 300 } },
  { id: 'white', name: 'Mr. White’s gambit', text: 'Guess the civilians’ word as Mr. White', icon: 'key', goal: 1, value: () => stats().mrWhiteGuesses, reward: { std: 1 } },
  { id: 'online10', name: 'Night owl', text: 'Finish 10 games in online rooms', icon: 'globe', goal: 10, value: () => stats().onlineGames, reward: { coins: 300 } },
  { id: 'streak7', name: 'Devoted', text: 'Claim the login bonus 7 days in a row', icon: 'sun', goal: 7, value: () => stats().bestStreak, reward: { std: 1 } },
  { id: 'wishes50', name: 'Stargazer', text: 'Make 50 wishes', icon: 'moon', goal: 50, value: () => wallet().pulls, reward: { coins: 300 } },
  { id: 'frames10', name: 'Collector', text: 'Own 10 frames', icon: 'photo', goal: 10, value: () => wallet().owned.length, reward: { coins: 300 } },
  { id: 'legend', name: 'Legend', text: 'Get a Legendary frame', icon: 'crown', goal: 1, value: () => ownedOf('legendary'), reward: { coins: 200 } },
  { id: 'myth', name: 'Myth', text: 'Get a Mythical frame', icon: 'bolt', goal: 1, value: () => ownedOf('mythical'), reward: { coins: 500 } },
  // more games
  { id: 'games250', name: 'Night after night', text: 'Finish 250 games', icon: 'moon', goal: 250, value: () => stats().games, reward: { coins: 1000, enh: 2 } },
  { id: 'wins100', name: 'Unstoppable', text: 'Win 100 games', icon: 'crown', goal: 100, value: () => stats().wins, reward: { coins: 800, enh: 1 } },
  { id: 'mafia25', name: 'Made man', text: 'Play 25 games of Mafia', icon: 'godfather', goal: 25, value: () => stats().mafiaGames, reward: { coins: 400 } },
  { id: 'mafia100', name: 'Family business', text: 'Play 100 games of Mafia', icon: 'mafia', goal: 100, value: () => stats().mafiaGames, reward: { coins: 800, std: 2 } },
  { id: 'don20', name: 'The Godfather', text: 'Win 20 times on the Mafia team', icon: 'godfather', goal: 20, value: () => stats().mafiaTeamWins, reward: { coins: 600, enh: 1 } },
  { id: 'hero40', name: 'Pillar of the town', text: 'Win 40 times with the Town', icon: 'mayor', goal: 40, value: () => stats().townWins, reward: { coins: 600, enh: 1 } },
  { id: 'roles20', name: 'Thousand faces', text: 'Play 20 different Mafia roles', icon: 'shapeshifter', goal: 20, value: () => stats().roles.length, reward: { coins: 600, std: 1 } },
  { id: 'uc25', name: 'Word on the street', text: 'Play 25 games of Undercover', icon: 'eye', goal: 25, value: () => stats().ucGames, reward: { coins: 400 } },
  { id: 'uc100', name: 'Master of disguise', text: 'Play 100 games of Undercover', icon: 'spy', goal: 100, value: () => stats().ucGames, reward: { coins: 800, std: 2 } },
  { id: 'white3', name: 'Blank stare', text: 'Guess the civilians’ word 3 times as Mr. White', icon: 'key', goal: 3, value: () => stats().mrWhiteGuesses, reward: { coins: 500 } },
  { id: 'online50', name: 'Life of the party', text: 'Finish 50 games in online rooms', icon: 'globe', goal: 50, value: () => stats().onlineGames, reward: { coins: 600, enh: 1 } },
  // Deep Cover, Case of the Day, the casino
  { id: 'dc1k', name: 'Above the rooftops', text: 'Fly Luna 1,000 m in Deep Cover', icon: 'moon', goal: 1000, value: () => getPrefs().deepcover?.best ?? 0, reward: { coins: 300 } },
  { id: 'dc5k', name: 'Into the clouds', text: 'Fly Luna 5,000 m in Deep Cover', icon: 'moon', goal: 5000, value: () => getPrefs().deepcover?.best ?? 0, reward: { coins: 600 } },
  { id: 'dc15k', name: 'Touch the moon', text: 'Fly Luna 15,000 m in Deep Cover', icon: 'moon', goal: 15000, value: () => getPrefs().deepcover?.best ?? 0, reward: { coins: 1000, enh: 1 } },
  { id: 'dcdays7', name: 'Moth to a flame', text: 'Play the Deep Cover daily on 7 days', icon: 'sun', goal: 7, value: () => Object.keys(getPrefs().deepcover?.daily ?? {}).length, reward: { coins: 400 } },
  { id: 'dcdays30', name: 'Every night', text: 'Play the Deep Cover daily on 30 days', icon: 'sun', goal: 30, value: () => Object.keys(getPrefs().deepcover?.daily ?? {}).length, reward: { coins: 1000, enh: 1 } },
  { id: 'cases5', name: 'Junior detective', text: 'Solve 5 daily cases in Case of the Day', icon: 'detective', goal: 5, value: () => Object.keys(getPrefs().cases?.daily ?? {}).length, reward: { coins: 300 } },
  { id: 'cases30', name: 'Inspector', text: 'Solve 30 daily cases in Case of the Day', icon: 'detective', goal: 30, value: () => Object.keys(getPrefs().cases?.daily ?? {}).length, reward: { coins: 800, std: 1 } },
  { id: 'stars18', name: 'Case closed', text: 'Earn 18 stars in the Case of the Day story', icon: 'book', goal: 18, value: () => Object.values(getPrefs().cases?.story ?? {}).reduce((a, n) => a + n, 0), reward: { coins: 600 } },
  { id: 'heist1', name: 'Safecracker', text: 'Crack a vault in Casino Heist', icon: 'lock', goal: 1, value: () => getPrefs().casino?.heists ?? 0, reward: { coins: 300 } },
  { id: 'heist10', name: 'Ocean’s ten', text: 'Crack 10 vaults in Casino Heist', icon: 'key', goal: 10, value: () => getPrefs().casino?.heists ?? 0, reward: { coins: 800 } },
  { id: 'chips5k', name: 'High roller', text: 'Reach 5,000 chips in the casino', icon: 'chart', goal: 5000, value: () => getPrefs().casino?.best ?? 0, reward: { coins: 500 } },
  // collecting
  { id: 'wishes200', name: 'Wish upon a star', text: 'Make 200 wishes', icon: 'moon', goal: 200, value: () => wallet().pulls, reward: { coins: 600, enh: 1 } },
  { id: 'wishes500', name: 'Starfall', text: 'Make 500 wishes', icon: 'bolt', goal: 500, value: () => wallet().pulls, reward: { coins: 1000, enh: 2 } },
  { id: 'items30', name: 'Wardrobe', text: 'Own 30 skins', icon: 'photo', goal: 30, value: () => wallet().owned.length, reward: { coins: 500 } },
  { id: 'items60', name: 'Museum', text: 'Own 60 skins', icon: 'photo', goal: 60, value: () => wallet().owned.length, reward: { coins: 1000, std: 2 } },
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

/** How many rewards are waiting: drives the red dots. */
export function claimable(): number {
  let n = streakState().claimedToday ? 0 : 1;
  for (const m of todaysMissions()) { const s = missionState(m); if (s.done && !s.claimed) n++; }
  const all = allMissionsState();
  if (all.ready && !all.claimed) n++;
  for (const a of ACHIEVEMENTS) { const s = achState(a); if (s.done && !s.claimed) n++; }
  return n;
}
