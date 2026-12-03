export type Team = 'town' | 'mafia' | 'neutral';

export type RoleId =
  | 'citizen'
  | 'detective'
  | 'doctor'
  | 'bodyguard'
  | 'sheriff'
  | 'mafia'
  | 'godfather'
  | 'silencer'
  | 'jester'
  | 'survivor'
  | 'cupid'
  | 'bomb'
  | 'baker'
  | 'mayor'
  | 'hacker'
  | 'locksmith'
  | 'oracle'
  | 'gambler'
  | 'lightkeeper'
  | 'shapeshifter'
  | 'medium'
  | 'witness'
  | 'retributionist'
  | 'serialkiller'
  | 'janitor'
  | 'framer'
  | 'humbug'
  | 'coroner'
  | 'tracker'
  | 'spy'
  | 'executioner'
  | 'veteran'
  | 'journalist'
  | 'twin'
  | 'security';

export type MapId = 'village' | 'house' | 'hospital' | 'villa';

export type Phase =
  | 'lobby'
  | 'roleReveal'
  | 'night'
  | 'dayAnnounce'
  | 'discussion'
  | 'voting'
  | 'defense'
  | 'judgment'
  | 'voteResult'
  | 'gameOver';

export type TieRule = 'noElimination' | 'random' | 'revote';
export type VoteMode = 'plurality' | 'majority';

export type GameEventId =
  | 'blood_moon'
  | 'peaceful_night'
  | 'double_vote'
  | 'anonymous_vote'
  | 'short_fuse'
  | 'fog';

export interface GameSettings {
  /** role -> count. Citizens fill remaining slots automatically. */
  roles: Partial<Record<RoleId, number>>;
  discussionSeconds: number;
  /** Start with a calm first morning (meet, read your role) before the first night. */
  firstMorning?: boolean;
  firstMorningSeconds?: number;
  votingSeconds: number;
  nightSeconds: number;
  revealSeconds: number;
  voteMode: VoteMode;
  tieRule: TieRule;
  revealRolesOnDeath: boolean;
  allowSkipVote: boolean;
  doctorSelfHeal: boolean;
  sheriffShots: number;
  sheriffGuilt: boolean;
  survivorVests: number;
  randomEvents: boolean;
  eventChance: number; // 0..1 chance per phase
  firstNightKill: boolean;
  mafiaChat: boolean;
  theme: string;
  /** Hide who voted for whom; only totals are shown. */
  secretVotes: boolean;
  /** The Mafia also chooses where and how the victim dies. */
  mafiaChooseScene: boolean;
  /** Hard mode (10+ players): public traits, the Detective gets three clue words instead of a verdict. */
  hardMode: boolean;
  /** Trial: the top-voted player defends, then the town votes guilty or innocent. */
  trial: boolean;
  defenseSeconds: number;
  judgmentSeconds: number;
  /** Dead players may leave one last message. */
  lastWords: boolean;
  /** Where the game takes place; decides crime-scene rooms and murder methods. */
  map: MapId | 'random';
  /** Realistic mode: everyone hides in a room of the map at night; the Mafia raids a room instead of picking a player. */
  realisticMode?: boolean;
  /** How the night plays: 'classic' (just pick, no tasks, no special moves), 'task' (abilities behind a quick task, special moves on),
   *  'realistic' (tasks plus hiding in rooms). Missing = 'task', the behaviour before modes existed. */
  playMode?: 'classic' | 'task' | 'realistic';
  /** Task/Realistic: special moves come as cards dealt at random from night 2, kept until used (max 2) */
  moveCards?: boolean;
  /** the host does not play: they watch everything as the game master (a big screen) */
  gmHost?: boolean;
  /** online rooms: a short tutorial video plays on the host's screen before the cards are dealt. On unless turned off. */
  tutorialVideo?: boolean;
  /** the quick role set that made `roles` (cleared when roles are changed by hand); the engine ignores it */
  roleSet?: 'important' | 'nocitizen' | 'random';
  /** Realistic mode: town powers can be jammed (no action) or come back corrupted. On unless turned off. */
  interference?: boolean;
  /** Local mode only: prompt every player at night so roles can't be inferred. */
  promptAllAtNight: boolean;
  /** Local mode only: secret ballot pass-and-play voting vs open voting. */
  secretBallot: boolean;
}

export interface PlayerState {
  /** special-move cards in hand (night action kinds), and the one dealt this night */
  moveCards?: string[];
  newCard?: string;
  id: string;
  name: string;
  avatar: number;
  isHost: boolean;
  connected: boolean;
  role: RoleId;
  alive: boolean;
  silenced: boolean;
  /** Bodyguard: id of guarded player (fixed once chosen) */
  guardTarget?: string;
  guardUsed?: boolean;
  shotsLeft?: number;
  vestsLeft?: number;
  diedOn?: { phase: 'night' | 'day'; day: number; cause: DeathCause };
  /** Doctor: last protected player (no repeat) */
  lastTarget?: string;
  /** Retributionist: the power taken from a dead player */
  ability?: RoleId;
  absorbed?: boolean;
  /** Silencer: last night a player was silenced (cooldown) */
  silencerLastNight?: number;
  /** Oracle: who is being studied and how far the vision has come */
  oracle?: { target: string; stage: number };
  /** Gambler: correct guesses, lucky charms, and the day a bad bet costs the vote */
  gamblerWins?: number;
  charm?: number;
  noVoteDay?: number;
  /** Witness: the killer seen in their last moment */
  sawKiller?: string;
  /** Hard mode trait id (public) */
  trait?: string;
  /** Profile photo as a small data URL */
  photo?: string;
  /** cosmetic frame around the avatar */
  frame?: string;
  /** Cupid's lovers: if one dies the other dies of heartbreak */
  loverId?: string;
  /** Jester: lynched -> wins */
  jesterWon?: boolean;
  /** Executioner: the player they must get voted out, and whether they managed it */
  execTarget?: string;
  execWon?: boolean;
  /** one-time powers already spent */
  janitorUsed?: boolean;
  journalistUsed?: boolean;
  alertsLeft?: number;
  /** body cleaned by the Janitor: role stays hidden */
  cleaned?: boolean;
  /** the cleaner missed a spot: the Coroner can still read the body */
  stained?: boolean;
  /** Janitor planted evidence on this body pointing at another player */
  plantedOn?: string;
  /** a Godfather's gold ring was left on this body (and where the Godfather hid) */
  ring?: { room?: string };
  /** cooldowns and one-time powers */
  janitorLast?: number;
  contractUsed?: boolean;
  surgeryUsed?: boolean;
  repairLast?: number;
  /** Security Guard: played the tape for everyone */
  replayUsed?: boolean;
  /** Gambler: double-or-nothing used; a power won for one night */
  doubleBetUsed?: boolean;
  stolen?: { role: RoleId; night: number } | null;
  /** Serial Killer: kills so far and frenzies spent (one frenzy per two kills) */
  skKills?: number;
  frenzyUsed?: number;
  /** Spy, Witness, Twin: once-per-game tricks */
  wiretapUsed?: boolean;
  premonitionUsed?: boolean;
  /** Bodyguard's last stand, spent */
  lastStandUsed?: boolean;
  /** Retributionist raised someone already */
  riseUsed?: boolean;
  /** a dead player raised for this day only: may talk and vote */
  risenDay?: number;
  bondUsed?: boolean;
  /** Oracle: the one-time flash vision used, and blind until this night */
  flashUsed?: boolean;
  blindUntil?: number;
  /** Lightkeeper: last floodlight night */
  floodLast?: number;
  /** Locksmith: room locked last night (no two nights in a row) */
  lastLockedRoom?: string;
  /** Mafia intimidation: used, and the day this player was threatened (no vote, scared silent at first) */
  intimidateUsed?: boolean;
  intimidatedDay?: number;
  muteUntil?: number;
  /** Jester / Executioner one-time tricks */
  fakeGuiltUsed?: boolean;
  switchUsed?: boolean;
  rumorUsed?: boolean;
  /** realistic mode: the room this player hid in last night */
  hideRoom?: string;
  /** the second set of secret moves (one use each) */
  truearrowUsed?: boolean;
  crumbsUsed?: boolean;
  lineupUsed?: boolean;
  /** Tracker GPS: the player followed every night from now on, and since which night */
  gpsTarget?: string;
  gpsSince?: number;
  daylightUsed?: boolean;
  liveUsed?: boolean;
  seanceUsed?: boolean;
  martialUsed?: boolean;
  /** Bomb: the vest went to someone else (this Bomb no longer blows), and who wears one */
  wireUsed?: boolean;
  defused?: boolean;
  wiredBy?: string;
  curfewUsed?: boolean;
  /** Silencer's permanent gag: used, and who is gagged by whom */
  gagUsed?: boolean;
  gaggedBy?: string;
  hijackUsed?: boolean;
  /** Hacker: no hacks before this night (after a hijack) */
  hackPauseUntil?: number;
  /** Shapeshifter: faked their death; the role shown on the "body" */
  fakeDeathUsed?: boolean;
  fakeDead?: boolean;
  /** the role the town is shown for this player (a faked death, a scapegoat) */
  fakeRole?: RoleId;
  eraseUsed?: boolean;
  scapegoatUsed?: boolean;
  /** Framer: no framing before this night */
  framerPauseUntil?: number;
  decoyUsed?: boolean;
  smearUsed?: boolean;
  /** The Humbug: who was robbed last night, when each player was last robbed, and the big theft */
  humbugLast?: string;
  humbugRobbed?: Record<string, number>;
  humbugPauseUntil?: number;
  stealXmasUsed?: boolean;
  /** who killed this player (for the Coroner's line-up) */
  killedBy?: string;
}

export type DeathCause = 'mafia' | 'sheriff' | 'vote' | 'guilt' | 'bomb' | 'heartbreak' | 'serial' | 'veteran' | 'exposed' | 'curse' | 'laststand';

export interface NightAction {
  actorId: string;
  targetId: string | null; // null = skip
}

export interface NightActions {
  /** mafia member id -> target */
  mafia: Record<string, string | null>;
  detective: Record<string, string | null>;
  doctor: Record<string, string | null>;
  bodyguard: Record<string, string | null>;
  sheriff: Record<string, string | null>;
  silencer: Record<string, string | null>;
  survivor: Record<string, boolean>; // use vest
  cupid: Record<string, [string, string] | null>;
  baker: Record<string, string | null>;
  hacker: Record<string, string | null>;
  locksmith: Record<string, string | null>;
  oracle: Record<string, string | null>;
  lightkeeper: Record<string, string | null>;
  shapeshifter: Record<string, string | null>;
  retributionist: Record<string, string | null>;
  gambler: Record<string, { target: string; role: RoleId } | null>;
  scene: Record<string, { room: string; method: string } | null>;
  serialkiller: Record<string, string | null>;
  janitor: Record<string, string | null>;
  contract: Record<string, string | null>;
  surgery: Record<string, string | null>;
  stakeout: Record<string, string | null>;
  repair: Record<string, boolean>;
  flash: Record<string, string | null>;
  roomsense: Record<string, string | null>;
  floodlight: Record<string, string | boolean | null>;
  alarm: Record<string, boolean>;
  replay: Record<string, boolean>;
  doublebet: Record<string, boolean>;
  frenzy: Record<string, string | null>;
  wiretap: Record<string, boolean>;
  premonition: Record<string, boolean>;
  laststand: Record<string, boolean>;
  rise: Record<string, string | null>;
  bond: Record<string, boolean>;
  lockroom: Record<string, string | null>;
  intimidate: Record<string, string | null>;
  fakeguilt: Record<string, boolean>;
  switchtarget: Record<string, string | null>;
  rumor: Record<string, string | null>;
  interrogate: Record<string, string | null>;
  framer: Record<string, string | null>;
  coroner: Record<string, string | null>;
  tracker: Record<string, string | null>;
  veteran: Record<string, boolean>;
  journalist: Record<string, string | null>;
  /** the second set of secret moves */
  truearrow: Record<string, [string, string] | null>;
  crumbs: Record<string, string | null>;
  lineup: Record<string, string | null>;
  gps: Record<string, string | null>;
  daylight: Record<string, string | null>;
  live: Record<string, boolean>;
  seance: Record<string, boolean>;
  martial: Record<string, boolean>;
  wire: Record<string, string | null>;
  curfew: Record<string, boolean>;
  gag: Record<string, string | null>;
  hijack: Record<string, [string, string] | null>;
  fakedeath: Record<string, boolean>;
  erase: Record<string, string | null>;
  scapegoat: Record<string, string | null>;
  decoy: Record<string, boolean>;
  /** Framer's mass hysteria */
  smear: Record<string, boolean>;
  /** The Humbug: rob one player's power tonight, or steal Christmas from the whole town */
  humbug: Record<string, string | null>;
  stealxmas: Record<string, boolean>;
  /** realistic mode */
  hide: Record<string, string | null>;
  raid: Record<string, string | null>;
  security: Record<string, string | null>;
}

/** What one CCTV camera recorded during the night (realistic mode). */
export interface CameraFeed {
  room: string;
  cam: string;
  /** players seen hiding in the room when the lights went out */
  seen: string[];
  /** timestamped events, English phrases with {placeholders} already filled */
  events: { time: string; text: string }[];
}

export interface ClueCard {
  word: string;
  /** whose trait the word hints at; only sent to the Detective once inspected */
  owner: string;
}

/** Crime-scene report. All strings are English phrases, translated on display. */
export interface CrimeScene {
  room: string;
  method: string;
  time: string; // HH:MM
  clue: string;
}

export interface Death {
  playerId: string;
  cause: DeathCause;
  /** who caused it (sheriff, bomb chain) */
  by?: string;
  scene?: CrimeScene;
}

export interface NightReport {
  night: number;
  deaths: Death[];
  saved: boolean; // doctor save happened (publicly announced generically)
  /** a Doctor's protection stopped an attack tonight */
  healed?: boolean;
  guarded: boolean;
  silenced: string | null;
  /** private results */
  /** The Humbug stole Christmas: every town power failed; the three names of the green trail */
  xmasStolen?: boolean;
  greenTrail?: string[];
  investigations: Record<string, { targetId: string; result: 'suspicious' | 'innocent' }>;
  mafiaTarget: string | null;
  peaceful: boolean;
  /** hard mode: detective id -> three clue cards */
  clues: Record<string, ClueCard[]>;
  /** how many cards each Detective may inspect the next day (1 or 2) */
  clueReveals: Record<string, number>;
  clueInspected: Record<string, number[]>;
  /** players who received the Baker's bread tonight */
  bread: string[];
  /** Cupid bound two lovers tonight */
  lovers: boolean;
  /** realistic mode: the room the Mafia raided and the CCTV feeds */
  raidRoom?: string | null;
  /** every room the Mafia searched (several when a lone Mafia got the raid bonus) */
  raidRooms?: string[];
  /** players whose action came back corrupted */
  corrupted?: string[];
  /** brought back to life by the Doctor's emergency surgery */
  revived?: string[];
  /** CCTV alarms that went off, public: the room, and whether the raiders fled */
  alarms?: { room: string; stopped: boolean }[];
  /** the Security Guard played last night's tape for everyone */
  publicFootage?: { by: string; feed: CameraFeed } | null;
  /** the Lightkeeper floodlit the whole town this night */
  floodlit?: boolean;
  /** Sheriff interrogation, shown to everyone: whose heart raced */
  interrogation?: { sheriff: string; target: string; spike: boolean } | null;
  cameras?: Record<string, CameraFeed>;
  /** the Journalist's public story */
  news?: { targetId: string; role: RoleId } | null;
}

export interface VoteRecord {
  voterId: string;
  targetId: string | null; // null = skip
}

export interface VoteResult {
  day: number;
  tally: Record<string, number>; // targetId or 'skip' -> votes
  votes: VoteRecord[];
  eliminated: string | null;
  tie: boolean;
  revote: boolean; // this result triggers a revote
  tiedIds: string[];
  jesterWin: boolean;
  /** chained deaths after the elimination: heartbreak, bomb blast */
  extraDeaths: Death[];
  /** set when the elimination went through a trial */
  trial?: TrialResult;
}

export type Verdict = 'guilty' | 'innocent' | 'abstain';

export interface TrialResult {
  accused: string;
  guilty: number;
  innocent: number;
  votes: { voterId: string; verdict: Verdict }[];
  spared: boolean;
}

export interface TrialState {
  accused: string;
  nomination: VoteResult;
  verdicts: Record<string, Verdict>;
}

export interface ChatMessage {
  id: string;
  from: string; // player id or 'system'
  name: string;
  text: string;
  channel: 'public' | 'mafia' | 'dead' | 'lovers';
  ts: number;
}

export interface LogEntry {
  id: string;
  ts: number;
  kind: 'info' | 'death' | 'vote' | 'event' | 'phase' | 'win';
  text: string;
  /** optional restricted visibility: list of player ids */
  onlyFor?: string[];
}

export interface WinInfo {
  team: Team | 'draw';
  winners: string[]; // player ids
  reason: string;
}

/** One thing a player did in the night, for the end-of-game recap. */
export interface RecapAct { by: string; kind: string; target: string | null; second?: string | null }
/** A night as it really happened, shown to everyone once the game is over. */
export interface RecapNight { night: number; acts: RecapAct[]; deaths: Death[]; healed?: boolean; saved?: boolean; guarded?: boolean }

export interface GameState {
  /** the game master: the host when they do not play; sees every role */
  gmId?: string | null;
  id: string;
  seed: number;
  settings: GameSettings;
  players: PlayerState[];
  phase: Phase;
  day: number; // increments at each night
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  actions: NightActions;
  votes: VoteRecord[];
  revoteCandidates: string[] | null;
  revoteCount: number;
  nightReports: NightReport[];
  voteResults: VoteResult[];
  log: LogEntry[];
  chat: ChatMessage[];
  activeEvent: GameEventId | null;
  eventHistory: { phase: Phase; day: number; event: GameEventId }[];
  doubleVoter: string | null;
  /** today's bread holders: their vote counts double */
  bread: string[];
  /** the map actually in play (resolved from 'random') */
  map: MapId;
  /** realistic mode, lone Mafia in a small town: how many rooms they may raid tonight ('all' = pick a person) */
  raidSlots?: number | 'all' | null;
  /** players whose power is jammed tonight (signal interference) */
  jammed?: string[];
  /** Hacker: a successful hack waiting for the given night, and the hack running tonight */
  hackPending?: { mode: 'buff' | 'nerf'; night: number } | null;
  activeHack?: 'buff' | 'nerf' | null;
  /** realistic mode NERF: players whose map is scrambled tonight (they hide at random) */
  mapHacked?: string[];
  /** Godfather contract: the player marked for tomorrow's vote, and the night the reward pays out */
  contract?: { target: string; day: number } | null;
  contractReward?: number | null;
  /** CCTV repair: the night whose jamming is halved */
  repairedNight?: number | null;
  /** Lightkeeper floodlight: the night with no jamming, map hacks or NERF */
  litNight?: number | null;
  /** Jester's last laugh: a voter cursed to die on the given night */
  jesterCurse?: { target: string; night: number; by: string } | null;
  trial: TrialState | null;
  /** Medium's séance: the dead vote on this day */
  spiritDay?: number | null;
  /** Mayor's martial law: on this day the Mayor's vote decides alone */
  martial?: { mayor: string; day: number } | null;
  /** Framer's scapegoat: if voted out by `until`, shown as Mafia */
  scapegoat?: { target: string; framer: string; until: number } | null;
  /** Framer's mass hysteria: every Detective check until `until` is rigged. `all`: the whole town looks Suspicious and the
   *  Mafia (and the Framer) look Innocent; otherwise only `targets` look Suspicious, and so does the Framer. */
  smear?: { framer: string; until: number; all: boolean; targets: string[] } | null;
  /** playerId -> last words */
  lastWords: Record<string, string>;
  revealAcks: string[];
  /** every night's real actions, revealed in the recap at the end */
  recap?: RecapNight[];
  winner: WinInfo | null;
  startedAt: number | null;
  endedAt: number | null;
}

/** What a specific player is allowed to see. */
export interface PublicPlayer {
  /** a dead player raised by the Retributionist for today: may talk and vote */
  risen?: boolean;
  id: string;
  name: string;
  avatar: number;
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  silenced: boolean;
  lastWords?: string;
  trait?: string;
  photo?: string;
  frame?: string;
  role: RoleId | null; // revealed only when allowed
  team: Team | null;
}

export interface NightPrompt {
  kind: 'mafia' | 'scene' | 'hide' | 'truearrow' | 'crumbs' | 'lineup' | 'gps' | 'daylight' | 'live' | 'seance' | 'martial' | 'wire' | 'curfew' | 'gag' | 'hijack' | 'fakedeath' | 'erase' | 'scapegoat' | 'decoy' | 'smear' | 'humbug' | 'stealxmas' | 'contract' | 'surgery' | 'stakeout' | 'repair' | 'flash' | 'roomsense' | 'floodlight' | 'lockroom' | 'alarm' | 'replay' | 'doublebet' | 'frenzy' | 'wiretap' | 'premonition' | 'bond' | 'laststand' | 'rise' | 'intimidate' | 'fakeguilt' | 'switchtarget' | 'rumor' | 'interrogate' | 'raid' | 'security' | 'serialkiller' | 'janitor' | 'framer' | 'coroner' | 'tracker' | 'veteran' | 'journalist' | 'detective' | 'doctor' | 'bodyguard' | 'sheriff' | 'silencer' | 'survivor' | 'cupid' | 'baker' | 'hacker' | 'locksmith' | 'oracle' | 'gambler' | 'lightkeeper' | 'shapeshifter' | 'retributionist' | 'none';
  targets: string[];
  canSkip: boolean;
  submitted: boolean;
  current: string | null | boolean | string[];
  /** how many targets must be picked (Cupid picks 2) */
  pick?: number;
  /** Gambler: roles that can be guessed */
  roles?: RoleId[];
  /** Mafia scene choice */
  rooms?: string[];
  /** an extra ability the player may ignore: it never holds up the night */
  optional?: boolean;
  /** Hacker: the hack modes to choose from */
  options?: string[];
  methods?: string[];
  note?: string;
}

export interface NotebookEntry {
  night: number;
  targetId?: string;
  result?: 'suspicious' | 'innocent';
  clues?: string[];
  /** owners revealed by ID checks, aligned with clues */
  clueOwners?: (string | null)[];
  fog?: boolean;
}

export interface ClientView {
  id: string;
  phase: Phase;
  day: number;
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  settings: GameSettings;
  players: PublicPlayer[];
  me: {
    id: string;
    role: RoleId;
    team: Team;
    alive: boolean;
    /** raised for today by the Retributionist */
    risen?: boolean;
    silenced: boolean;
    allies: string[];
    shotsLeft?: number;
    vestsLeft?: number;
    guardTarget?: string;
    guardUsed?: boolean;
    loverId?: string;
    canLeaveLastWords: boolean;
    notebook: NotebookEntry[];
    power: RoleId;
    sawKiller?: string;
    gamblerWins?: number;
    charm?: number;
    noVoteToday?: boolean;
    /** Medium's séance: the dead vote today */
    spiritVote?: boolean;
    /** Mayor's martial law today */
    martial?: boolean;
    mayorDouble?: boolean;
    execTarget?: string;
    alertsLeft?: number;
    hideRoom?: string;
    jammed?: boolean;
    /** Mafia only: the hack running tonight and one waiting for a later night */
    hack?: { active: 'buff' | 'nerf' | null; pending: 'buff' | 'nerf' | null };
    /** special-move cards in hand, and the one dealt tonight */
    moveCards?: string[];
    newCard?: string;
  } | null;
  /** game master view: every role, and tonight's choices */
  gm?: { roles: Record<string, RoleId>; night: { by: string; kind: string; target: string }[] } | null;
  trial: { accused: string; voted: number; voters: number; myVerdict: Verdict | null } | null;
  /** players who died this round and may still leave last words */
  recentlyDead: string[];
  nightPrompts: NightPrompt[];
  lastNight: Omit<NightReport, 'investigations' | 'mafiaTarget' | 'clues' | 'clueReveals' | 'clueInspected' | 'cameras' | 'raidRoom' | 'raidRooms' | 'corrupted'> & {
    myInvestigation: { targetId: string; result: 'suspicious' | 'innocent' } | null;
    myClues: { word: string; ownerId: string | null }[] | null;
    myClueChecksLeft: number;
    mafiaTarget: string | null;
    myCamera: CameraFeed | null;
    myCorrupted: boolean;
  } | null;
  votes: { voterId: string; targetId: string | null }[] | null; // null when anonymous
  myVote: string | null | undefined; // undefined = not voted
  voteTally: Record<string, number>;
  lastVote: VoteResult | null;
  /** the whole story, only once the game is over */
  recap?: { nights: RecapNight[]; votes: VoteResult[] } | null;
  revoteCandidates: string[] | null;
  log: LogEntry[];
  chat: ChatMessage[];
  activeEvent: GameEventId | null;
  doubleVoter: string | null;
  bread: string[];
  map: MapId;
  revealAcks: string[];
  winner: WinInfo | null;
  mafiaTargetVotes: Record<string, string | null> | null;
  eventHistory: { phase: Phase; day: number; event: GameEventId }[];
  /** this dawn / verdict is the last screen before the game ends */
  ending: boolean;
  startedAt: number | null;
  endedAt: number | null;
}
