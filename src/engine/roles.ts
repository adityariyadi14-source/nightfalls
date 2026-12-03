import type { RoleId, Team } from './types';

export interface RoleDef {
  id: RoleId;
  name: string;
  team: Team;
  short: string;
  description: string;
  nightAction: boolean;
  icon: string; // 3-letter file code, e.g. DET
  color: string;
  /** core roles are placed by auto-balance; special roles only when the host adds them */
  category?: 'core' | 'special';
}

export const ROLES: Record<RoleId, RoleDef> = {
  citizen: {
    id: 'citizen',
    name: 'Citizen',
    team: 'town',
    short: 'Find and eliminate the Mafia.',
    description:
      'You have no special ability. Use discussion, logic, and your vote to find the Mafia before they find you.',
    nightAction: false,
    icon: 'CIT',
    color: '#d8d0c4'
  },
  detective: {
    id: 'detective',
    name: 'Detective',
    team: 'town',
    short: 'Investigate one player every night.',
    description:
      'Each night, choose one player to investigate. You learn whether they are Suspicious (Mafia) or Innocent. Beware: the Godfather appears innocent. Instead, you can stake out a house or a room, but you might be spotted.',
    nightAction: true,
    icon: 'DET',
    color: '#8cc8ec'
  },
  doctor: {
    id: 'doctor',
    name: 'Doctor',
    team: 'town',
    short: 'Protect one player every night.',
    description:
      'Each night, choose one player to protect. If the Mafia attacks them, they survive. You may not protect the same player two nights in a row. Once per game you can try emergency surgery on someone who died the night before.',
    nightAction: true,
    icon: 'DOC',
    color: '#8fdcaa'
  },
  bodyguard: {
    id: 'bodyguard',
    name: 'Bodyguard',
    team: 'town',
    short: 'Permanently guard one player. One-time shield.',
    description:
      'Once per game, choose one player to guard. Your choice is permanent. The first attack on that player is blocked.',
    nightAction: true,
    icon: 'GRD',
    color: '#e6cc80',
    category: 'special'
  },
  sheriff: {
    id: 'sheriff',
    name: 'Sheriff',
    short: 'Limited shots to eliminate suspects at night.',
    team: 'town',
    description:
      'You carry a limited number of bullets. At night you may shoot a player. If you shoot an innocent townsperson, guilt may consume you. Instead of shooting, you can interrogate someone: at dawn everyone sees whether their heart raced, but the town learns you are the Sheriff.',
    nightAction: true,
    icon: 'SHF',
    color: '#ec9f68',
    category: 'special'
  },
  mafia: {
    id: 'mafia',
    name: 'Mafia',
    team: 'mafia',
    short: 'Eliminate one player every night.',
    description:
      'Each night, the Mafia agrees on one player to eliminate. Blend in during the day and avoid suspicion.',
    nightAction: true,
    icon: 'MAF',
    color: '#ff2b3d'
  },
  godfather: {
    id: 'godfather',
    name: 'Godfather',
    team: 'mafia',
    short: 'Leads the Mafia. Appears innocent to the Detective.',
    description:
      'You lead the Mafia. Your choice of target overrides the others. Detectives see you as Innocent. Once per game you can put a contract on someone: if the town votes them out, the Mafia is rewarded.',
    nightAction: true,
    icon: 'GDF',
    color: '#ff6a55'
  },
  silencer: {
    id: 'silencer',
    name: 'Silencer',
    team: 'mafia',
    short: 'Silence a player. Not on night 1; once every 3 nights.',
    description:
      'You are part of the Mafia. From the second night, you can silence one player for the next day, then you must wait three nights before silencing again. You also help choose the Mafia target.',
    nightAction: true,
    icon: 'SIL',
    color: '#e0457a',
    category: 'special'
  },
  jester: {
    id: 'jester',
    name: 'Jester',
    team: 'neutral',
    short: 'Win by getting voted out.',
    description:
      'You win if the town votes you out. Act suspicious, but not too suspicious. Being killed at night is a loss. When you are voted out, one of your voters is cursed and dies the next night. Once per game you can act guilty so a Detective sees you as suspicious.',
    nightAction: false,
    icon: 'JST',
    color: '#c49cff',
    category: 'special'
  },
  cupid: {
    id: 'cupid',
    name: 'Cupid',
    team: 'town',
    short: 'Bind two players as lovers on the first night.',
    description:
      'On the first night, choose two players to fall in love (you may choose yourself). The lovers learn who each other is. If one lover dies, by night or by vote, the other dies of a broken heart.',
    nightAction: true,
    icon: 'CPD',
    color: '#ff8fb8',
    category: 'special'
  },
  bomb: {
    id: 'bomb',
    name: 'Bomb',
    team: 'town',
    short: 'Explode and take your killer with you.',
    description:
      'You have no night action, but you are wired to blow. If the Mafia kills you, the blast takes one of them with you. If the town votes you out, the blast takes one of the players who voted for you.',
    nightAction: false,
    icon: 'BMB',
    color: '#ffb347',
    category: 'special'
  },
  baker: {
    id: 'baker',
    name: 'Baker',
    team: 'town',
    short: 'Give bread each night. Bread doubles a vote.',
    description:
      'Each night, deliver fresh bread to another player. The whole town sees who got bread, and that player\'s vote counts double the next day. Feed the people you trust.',
    nightAction: true,
    icon: 'BKR',
    color: '#e9c28a',
    category: 'special'
  },
  mayor: {
    id: 'mayor',
    name: 'Mayor',
    team: 'town',
    short: 'Your vote counts twice, every other day.',
    description: 'You lead the town. On odd-numbered days (day 1, 3, 5…) your vote counts twice. On even days it recharges and counts once.',
    nightAction: false,
    icon: 'MYR',
    color: '#f2d06b',
    category: 'special'
  },
  hacker: {
    id: 'hacker',
    name: 'Hacker',
    team: 'mafia',
    short: 'Hack the town: BUFF the Mafia or NERF the town.',
    description: 'You are part of the Mafia. Every other night (1, 3, 5…) you crack a puzzle and launch a hack that runs the following night: BUFF gives the Mafia extra rooms to raid or a chance at a second victim; NERF scrambles the town’s maps and jams their powers. Each hack works 3 times out of 4. You also help choose the Mafia target.',
    nightAction: true,
    icon: 'HCK',
    color: '#4dff9a',
    category: 'special'
  },

  locksmith: {
    id: 'locksmith',
    name: 'Locksmith',
    team: 'town',
    short: 'Lock one player’s ability for the night.',
    description: 'Each night, lock one player. Whatever ability they have does nothing tonight, including a Mafia member’s vote on who dies. If they try to use it, you catch them red-handed and learn their role. In realistic mode you can also lock a whole room.',
    nightAction: true,
    icon: 'LCK',
    color: '#c9a36b',
    category: 'special'
  },
  oracle: {
    id: 'oracle',
    name: 'Oracle',
    team: 'town',
    short: 'Learn one player’s identity, a little more each night.',
    description: 'Each night, study one player. Night one reveals whether they act at night, the next reveals their team, the third reveals their exact role. Switching to someone else starts over. Once per game, a flash vision shows an exact role at once, but it can lie and it cracks your crystal for two nights.',
    nightAction: true,
    icon: 'ORC',
    color: '#b18cff',
    category: 'special'
  },
  gambler: {
    id: 'gambler',
    name: 'Gambler',
    team: 'neutral',
    short: 'Guess roles. Win big or pay the price.',
    description: 'Each night, guess one player’s role. Guess right and you earn a lucky charm that survives one attack. Guess wrong and you lose your vote the next day. Once per game you can bet double or nothing: a right guess also steals that player’s power for one night. You win if you are alive at the end with at least one correct guess.',
    nightAction: true,
    icon: 'GMB',
    color: '#ffcf4d',
    category: 'special'
  },
  lightkeeper: {
    id: 'lightkeeper',
    name: 'Lightkeeper',
    team: 'town',
    short: 'Shield the town from locks, glitches and hacks.',
    description: 'In games with a Locksmith, a Hacker or Realistic mode. Each night, shine your light on one player: they cannot be locked or hacked tonight. Every third night, floodlight the whole town against glitches, locks and hacks, but the Mafia may spot you.',
    nightAction: true,
    icon: 'LGT',
    color: '#ffe9a8',
    category: 'special'
  },
  shapeshifter: {
    id: 'shapeshifter',
    name: 'Shapeshifter',
    team: 'mafia',
    short: 'Disguise yourself as another player at night.',
    description: 'You are part of the Mafia. Each night, take another player’s shape: anyone investigating you tonight sees that player’s identity instead of yours. You also help choose the Mafia target.',
    nightAction: true,
    icon: 'SHP',
    color: '#ff7ad9',
    category: 'special'
  },
  medium: {
    id: 'medium',
    name: 'Medium',
    team: 'town',
    short: 'Talk with the dead at night.',
    description: 'At night you can hear and speak with the spirits of the dead. Ask them what they saw before they died.',
    nightAction: false,
    icon: 'MED',
    color: '#9ee6ff',
    category: 'special'
  },
  witness: {
    id: 'witness',
    name: 'Witness',
    team: 'town',
    short: 'If you are murdered, you see your killer.',
    description: 'If the Mafia kills you at night, you see who did it in your last moment. Use your last words well. Once per game you can trust a bad feeling: if you are attacked that night, you slip away alive and see the attacker.',
    nightAction: false,
    icon: 'WIT',
    color: '#e0e0e0',
    category: 'special'
  },
  retributionist: {
    id: 'retributionist',
    name: 'Retributionist',
    team: 'town',
    short: 'Take a dead player’s power, once, for good.',
    description: 'Once per game, choose a dead player whose power you want. From the next night you use that ability as your own until you die.',
    nightAction: true,
    icon: 'RET',
    color: '#8fb0ff',
    category: 'special'
  },
  serialkiller: {
    id: 'serialkiller',
    name: 'Serial Killer',
    team: 'neutral',
    short: 'Kill one player every night. Win alone.',
    description: 'Each night, kill one player. The Mafia cannot kill you at night. Every two kills earn you a frenzy: one night with a second victim. You win if you are one of the last two players alive. Town and Mafia both want you dead.',
    nightAction: true,
    icon: 'SRK',
    color: '#c7c7c7',
    category: 'special'
  },
  janitor: {
    id: 'janitor',
    name: 'Janitor',
    team: 'mafia',
    short: 'Clean away one Mafia victim’s body.',
    description: 'You are part of the Mafia. Every third night, either CLEAN the Mafia’s victim (role never announced, scene wiped) or PLANT evidence pointing at an innocent. One time in four you leave a stain. You also help choose the Mafia target.',
    nightAction: true,
    icon: 'JAN',
    color: '#9aa7b0',
    category: 'special'
  },
  framer: {
    id: 'framer',
    name: 'Framer',
    team: 'mafia',
    short: 'Make an innocent look guilty.',
    description: 'You are part of the Mafia. Each night, frame one player: if the Detective investigates them tonight, they appear Suspicious. You also help choose the Mafia target.',
    nightAction: true,
    icon: 'FRM',
    color: '#b5546e',
    category: 'special'
  },
  grinch: {
    id: 'grinch',
    name: 'The Grinch',
    team: 'mafia',
    short: 'Steal one player’s power each night.',
    description: 'You are part of the Mafia. Each night, steal the presents of one player: their power does nothing tonight, and they wake up knowing it was stolen. You cannot rob the same player two nights in a row. You also help choose the Mafia target.',
    nightAction: true,
    icon: 'GRN',
    color: '#4caf50',
    category: 'special'
  },
  coroner: {
    id: 'coroner',
    name: 'Coroner',
    team: 'town',
    short: 'Examine a body for the truth.',
    description: 'Each night, examine one dead player. You learn their true role and which team killed them, even if the body was cleaned.',
    nightAction: true,
    icon: 'COR',
    color: '#a3d2c4',
    category: 'special'
  },
  tracker: {
    id: 'tracker',
    name: 'Tracker',
    team: 'town',
    short: 'Follow a player and see where they go.',
    description: 'Each night, follow one player. At dawn you learn who they visited, or that they stayed home.',
    nightAction: true,
    icon: 'TRK',
    color: '#c9b37a',
    category: 'special'
  },
  spy: {
    id: 'spy',
    name: 'Spy',
    team: 'town',
    short: 'Eavesdrop on the Mafia’s chat.',
    description: 'You can read the Mafia’s night chat, but the line is bad: names are hidden and some words are lost. You cannot write in it. Once per game you can tune the wiretap: seven times in ten you learn one Mafia member’s name.',
    nightAction: false,
    icon: 'SPY',
    color: '#7aa6c9',
    category: 'special'
  },
  executioner: {
    id: 'executioner',
    name: 'Executioner',
    team: 'neutral',
    short: 'Get your target voted out.',
    description: 'You are given one target from the town. You win if the town votes them out. If they die any other way, you become a Jester. Once per game you may swap your target for one of two others, and once per game you may start a rumor about anyone.',
    nightAction: false,
    icon: 'EXE',
    color: '#8f6f5a',
    category: 'special'
  },
  veteran: {
    id: 'veteran',
    name: 'Veteran',
    team: 'town',
    short: 'Go on alert and shoot every visitor.',
    description: 'Twice per game, go on alert for the night. Anyone who visits you that night is shot dead, friend or foe, and you cannot be killed while on alert.',
    nightAction: true,
    icon: 'VET',
    color: '#7f9a5b',
    category: 'special'
  },
  journalist: {
    id: 'journalist',
    name: 'Journalist',
    team: 'town',
    short: 'Publish one player’s role to everyone.',
    description: 'Once per game, investigate one player at night. The next morning, their role is printed in the paper for the whole town to read.',
    nightAction: true,
    icon: 'JRN',
    color: '#e8e2c9',
    category: 'special'
  },
  twin: {
    id: 'twin',
    name: 'Twin',
    team: 'town',
    short: 'You know your twin is innocent.',
    description: 'There are always two Twins. You know who your twin is, and both of you are Town. Trust each other. Once per game you can guard your twin at night: if they are attacked, you take the blow and they see who did it.',
    nightAction: false,
    icon: 'TWN',
    color: '#d6a2e8',
    category: 'special'
  },
  security: {
    id: 'security',
    name: 'Security Guard',
    team: 'town',
    short: 'Watch one room on CCTV.',
    description: 'Realistic mode only. Each night, watch one room through its camera: at dawn you see who hid there, who came in, what happened, and where the footprints lead. Every other night you can repair the network instead to fight glitches and hacks. Arm the alarm so a raid on your room rings for the whole town and may be scared off, and once per game play your tape for everyone.',
    nightAction: true,
    icon: 'CCT',
    color: '#9ef0c6',
    category: 'special'
  },
  survivor: {
    id: 'survivor',
    name: 'Survivor',
    team: 'neutral',
    short: 'Survive until the end of the game.',
    description:
      'You win if you are alive when the game ends, whoever else wins. You have a limited number of bulletproof vests to use at night.',
    nightAction: true,
    icon: 'SRV',
    color: '#b4dc66',
    category: 'special'
  }
};

export const ROLE_ORDER: RoleId[] = [
  'mafia',
  'godfather',
  'silencer',
  'detective',
  'doctor',
  'bodyguard',
  'sheriff',
  'cupid',
  'baker',
  'bomb',
  'mayor',
  'locksmith',
  'lightkeeper',
  'oracle',
  'medium',
  'witness',
  'retributionist',
  'hacker',
  'shapeshifter',
  'gambler',
  'jester',
  'survivor',
  'serialkiller',
  'executioner',
  'janitor',
  'framer',
  'grinch',
  'coroner',
  'tracker',
  'spy',
  'veteran',
  'journalist',
  'twin',
  'security',
  'citizen'
];

export const teamOf = (role: RoleId): Team => ROLES[role].team;
export const CORE_ROLES: RoleId[] = ['mafia', 'godfather', 'detective', 'doctor', 'citizen'];
export const isCoreRole = (role: RoleId) => CORE_ROLES.includes(role);
export const SPECIAL_ROLES: RoleId[] = ROLE_ORDER.filter((r) => !CORE_ROLES.includes(r));
export const isMafia = (role: RoleId) => ROLES[role].team === 'mafia';

export const TEAM_LABEL: Record<Team, string> = {
  town: 'Town',
  mafia: 'Mafia',
  neutral: 'Neutral'
};

/** Sensible default role spread for a player count. */
/** Balanced core roles for a player count. Special roles are never added automatically. */
export function suggestRoles(count: number): Partial<Record<RoleId, number>> {
  // about one Mafia per five players (one per four tilted 8- and 12-player games toward the Mafia)
  const mafiaCount = Math.max(1, Math.floor((count + 2) / 5));
  const r: Partial<Record<RoleId, number>> = {};
  // The Godfather looks innocent to the Detective: only worth it once the Mafia is 3 strong.
  if (mafiaCount >= 3) {
    r.godfather = 1;
    r.mafia = mafiaCount - 1;
  } else if (mafiaCount === 1 && count >= 6) {
    // a lone killer in a 6-7 player town is the Godfather: the Detective can't simply unmask them
    // (simulations: town won ~68% with a plain Mafia, ~50% with the Godfather)
    r.godfather = 1;
  } else {
    r.mafia = mafiaCount;
  }
  if (count >= 5) r.detective = 1;
  // 8 players is the first table with two Mafia: a second Detective evens it out
  // (simulations: town won ~35% with one Detective, ~50-59% with two)
  if (count === 8) r.detective = 2;
  if (count >= 6) r.doctor = 1;
  return r;
}

/** Re-balance the core roles for a new player count, keeping the host's special picks. */
export function rebalanceCore(roles: Partial<Record<RoleId, number>>, count: number): Partial<Record<RoleId, number>> {
  const specials = Object.fromEntries(Object.entries(roles).filter(([r]) => !CORE_ROLES.includes(r as RoleId)));
  return { ...specials, ...suggestRoles(count) };
}

/* ------------------------------------------------------------------ presets */

export type PresetId = 'classic' | 'fun' | 'chaos' | 'realistic' | 'random';
export const PRESETS: { id: PresetId; name: string; description: string }[] = [
  { id: 'classic', name: 'Classic', description: 'Mafia, Detective, Doctor and citizens. Best for first games.' },
  { id: 'fun', name: 'Fun', description: 'A few well-known special roles on top of the classic set.' },
  { id: 'chaos', name: 'Chaos', description: 'Lots of special roles. Expect surprises every night.' },
  { id: 'realistic', name: 'Realistic CCTV', description: 'Hide in rooms, raids, and a Security Guard on the cameras.' },
  { id: 'random', name: 'Random', description: 'Different special roles every game.' }
];

const MAFIA_SPECIALS: RoleId[] = ['silencer', 'hacker', 'shapeshifter', 'janitor', 'framer', 'grinch'];

/** Builds a playable role set for a preset. Mafia-team specials take regular Mafia slots, never add to them. */
export function presetRoles(id: PresetId, count: number, seed = Date.now()): { roles: Partial<Record<RoleId, number>>; realisticMode: boolean } {
  const base = suggestRoles(count);
  const mafiaSlots = (base.mafia ?? 0) + (base.godfather ?? 0);
  const roles: Partial<Record<RoleId, number>> = { ...base };
  const room = () => count - Object.values(roles).reduce((a, b) => a + (b ?? 0), 0);
  const add = (r: RoleId, n = 1) => {
    if (room() < n) return false;
    roles[r] = (roles[r] ?? 0) + n;
    return true;
  };
  const swapMafia = (r: RoleId) => {
    if ((roles.mafia ?? 0) < 1 || mafiaSlots < 2) return false;
    roles.mafia = (roles.mafia ?? 0) - 1;
    roles[r] = (roles[r] ?? 0) + 1;
    return true;
  };
  // keep at least ~a third of the town plain citizens so the game stays readable
  const baseTotal = Object.values(base).reduce((a, b) => a + (b ?? 0), 0);
  const cap = (share: number) => Math.max(Math.floor(count * share), count >= 5 ? baseTotal + 1 : 0);
  const fill = (list: RoleId[], share: number) => {
    for (const r of list) {
      if (Object.values(roles).reduce((a, b) => a + (b ?? 0), 0) >= cap(share)) break;
      if (r === 'security' && roles.security) continue;
      if (MAFIA_SPECIALS.includes(r)) swapMafia(r);
      else if (r === 'twin') add('twin', 2);
      else add(r);
    }
  };
  let realisticMode = false;
  if (id === 'fun') fill(['sheriff', 'jester', 'bodyguard', 'cupid', 'silencer', 'baker'], 0.6);
  else if (id === 'chaos') fill(['sheriff', 'jester', 'cupid', 'bomb', 'framer', 'mayor', 'gambler', 'serialkiller', 'oracle', 'veteran', 'janitor', 'tracker', 'witness', 'journalist'], 0.8);
  else if (id === 'realistic') {
    realisticMode = true;
    // 12-13 players leaned too far toward the Town in simulations: one more Mafia there
    if (count >= 12 && count <= 13) add('mafia');
    add('security');
    fill(['janitor', 'witness'], 0.5);
  } else if (id === 'random') {
    let s = seed >>> 0;
    const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const pool = SPECIAL_ROLES.filter((r) => r !== 'security' && r !== 'lightkeeper' && r !== 'godfather');
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    fill(pool, 0.65);
    if ((roles.locksmith ?? 0) > 0 && rand() < 0.5) add('lightkeeper');
  }
  for (const k of Object.keys(roles) as RoleId[]) if (!roles[k]) delete roles[k];
  return { roles, realisticMode };
}

/* ------------------------------------------------------------------ quick setup: modes and role sets */

export type PlayMode = 'classic' | 'task' | 'realistic';
export const PLAY_MODES: { id: PlayMode; name: string; description: string }[] = [
  { id: 'classic', name: 'Classic Mode', description: 'Plain Mafia. At night you just pick a player. No tasks, no special moves.' },
  { id: 'task', name: 'Task Mode', description: 'Powers are unlocked with a short task, and special roles get a secret move.' },
  { id: 'realistic', name: 'Realistic Mode', description: 'Task Mode, plus everyone hides in a room at night and the Mafia raids rooms.' }
];

export type RoleSetId = 'important' | 'nocitizen' | 'random';
export const ROLE_SETS: { id: RoleSetId; name: string; description: string }[] = [
  { id: 'important', name: 'The Important Only', description: 'Mafia, Godfather, Detective and Doctor. Everyone else is a Citizen.' },
  { id: 'nocitizen', name: 'No Citizen Allowed', description: 'Everyone has a special role. No Citizens, and no plain Mafia or Godfather.' },
  { id: 'random', name: 'Random', description: 'A mix: some Citizens and some special roles, different every game.' }
];

const MAFIA_SPECIAL_POOL: RoleId[] = ['silencer', 'framer', 'janitor', 'shapeshifter', 'hacker', 'grinch'];

/** Roles for a quick-setup role set. Mafia numbers always follow suggestRoles, so balance stays the same. */
export function roleSetRoles(id: RoleSetId, count: number, mode: PlayMode, seed = Date.now()): Partial<Record<RoleId, number>> {
  const base = suggestRoles(count);
  if (id === 'important') return { ...base };
  let s = seed >>> 0;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const realistic = mode === 'realistic';
  const mafiaSlots = (base.mafia ?? 0) + (base.godfather ?? 0);
  const roles: Partial<Record<RoleId, number>> = {};
  const used = () => Object.values(roles).reduce((a, b) => a + (b ?? 0), 0);
  // town and neutral specials that work in this mode (the Security Guard needs rooms; the Lightkeeper needs a lock or a hack)
  const townPool = shuffle(SPECIAL_ROLES.filter((r) => !isMafia(r) && r !== 'lightkeeper' && r !== 'twin' && (realistic || r !== 'security')));
  const neutralCap = Math.max(1, Math.floor(count / 6));
  let neutrals = 0;
  if (id === 'nocitizen') {
    const mafiaPool = shuffle([...MAFIA_SPECIAL_POOL]);
    for (let k = 0; k < mafiaSlots; k++) { const r = mafiaPool[k % mafiaPool.length]; roles[r] = (roles[r] ?? 0) + 1; }
    roles.detective = 1;
    if (count >= 5) roles.doctor = 1;
    if (realistic && count >= 6) roles.security = 1;
    for (const r of townPool) {
      if (used() >= count) break;
      if (roles[r]) continue;
      if (ROLES[r].team === 'neutral') { if (neutrals >= neutralCap) continue; neutrals++; }
      roles[r] = 1;
    }
    // more players than distinct roles: double up the safe ones
    const extra: RoleId[] = ['sheriff', 'bodyguard', 'tracker', 'baker', 'witness', 'coroner'];
    for (let k = 0; used() < count; k++) { const r = extra[k % extra.length]; roles[r] = (roles[r] ?? 0) + 1; }
    if ((roles.locksmith || roles.hacker) && used() < count) roles.lightkeeper = 1;
    return roles;
  }
  // random: the usual Mafia (one may become a Mafia special), and about half the town special
  Object.assign(roles, base);
  if (mafiaSlots >= 2 && (roles.mafia ?? 0) > 0 && rand() < 0.7) { roles.mafia = (roles.mafia ?? 0) - 1; const r = MAFIA_SPECIAL_POOL[Math.floor(rand() * MAFIA_SPECIAL_POOL.length)]; roles[r] = 1; if (!roles.mafia) delete roles.mafia; }
  if (realistic && count >= 6) roles.security = 1;
  const target = Math.min(count - 1, used() + Math.max(1, Math.round((count - used()) * 0.5)));
  for (const r of townPool) {
    if (used() >= target) break;
    if (roles[r]) continue;
    if (ROLES[r].team === 'neutral') { if (neutrals >= neutralCap) continue; neutrals++; }
    roles[r] = 1;
  }
  return roles;
}
