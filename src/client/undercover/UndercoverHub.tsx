import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createUcGame, defaultUcSettings, suggestedCounts, ucAdvance, ucAlive, ucGuess, ucPoints, ucVote, validateUc, UC_MAX_PLAYERS } from '../../undercover/engine';
import type { UcSettings, UcState } from '../../undercover/engine';
import { Avatar } from '../components/Avatar';
import { Button, Modal } from '../components/ui';
import { Icon } from '../components/Icon';
import { navigate } from '../lib/router';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { fileToSource, renderPhoto } from '../lib/photo';
import { toast } from '../lib/toast';
import { rewardGame, wornTag } from '../lib/cosmetics';
import { claimable } from '../lib/progress';
import { connect, profileExtra, send, useOnline } from '../online/socket';
import { ROOMS_AVAILABLE as ONLINE_AVAILABLE, P2P_MODE } from '../lib/env';
import { currentLang, t } from '../lib/i18n';
import { sfx } from '../lib/audio';
import { LangSwitch } from '../components/LangSwitch';
import { UcSettingsForm } from './UcSettingsForm';
import { Scoreboard, UC_ROLE } from './UndercoverGame';
import { WordFlipCard } from './WordFlipCard';
import { BoardStrings, CameraRig, Scatter, GlassCrack, HangingLamp, SpyMark, Stamp, Suspect, Tape, TapeSweep, TypeTitle, UcConfirm, useTension } from './kit';

/** Round buttons in the corners: back to the game picker (or one step back), and help. */
export function HomeButton({ to = '/' }: { to?: string }) {
  return (
    <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate(to); }} className="uc-round !h-12 !w-12 bg-[#efe9df] text-[#1c1816]" aria-label={to === '/' ? t('Choose game') : t('Back')}>
      <Icon name="back" size={20} />
    </button>
  );
}

function HelpButton() {
  return (
    <button type="button" data-edge="right" onClick={() => { sfx.click(); navigate('/undercover/intro'); }} className="uc-round !h-12 !w-12 bg-[#2f7fd0] font-['Anton'] text-[26px] text-white" aria-label={t('How to play')}>?</button>
  );
}

/** The player's ID, pinned to the board like a wanted poster. */
export function AgentCard() {
  const prefs = usePrefs();
  const [name, setName] = useState(prefs.name);
  const dirty = name.trim() !== prefs.name || !prefs.onboarded;
  const save = () => {
    if (!name.trim()) return;
    sfx.stamp();
    setPrefs({ name: name.trim().slice(0, 20), onboarded: true });
    sync();
  };
  const fileRef = useRef<HTMLInputElement>(null);
  const sync = () => {
    const p = getPrefs();
    send({ t: 'updateProfile', name: p.name, avatar: p.avatar, photo: p.photo ?? null, frame: wornTag(), fid: p.friendId ?? null, ...profileExtra() });
  };
  const shift = (d: number) => { sfx.click(); setPrefs({ avatar: (prefs.avatar + d + 24) % 24 }); sync(); };
  const onFile = async (f?: File) => {
    if (!f) return;
    try {
      const src = await fileToSource(f);
      setPrefs({ photoSrc: src, photoPixel: false, photo: await renderPhoto(src, false) });
      sync();
      sfx.stamp();
    } catch (e) {
      toast(t((e as Error).message), 'error');
    }
  };
  return (
    <motion.div initial={{ opacity: 0, y: 10, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} className="glass mx-auto max-w-sm p-4 pt-5">
      <div className="text-center font-['Anton'] text-[30px] uppercase leading-none tracking-wide text-[#1c1816]">{t('Agent')}</div>
      <div className="mt-1 bg-[#1c1816] py-0.5 text-center text-[11px] uppercase tracking-[0.25em] text-[#efe9df]">{t('Identity file')}</div>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex flex-col items-center gap-1.5">
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
          <motion.button type="button" whileTap={{ scale: 0.95 }} whileHover={{ rotate: 0 }} initial={{ rotate: -4 }} animate={{ rotate: -4 }} onClick={() => fileRef.current?.click()} className="group relative border-[6px] border-b-[22px] border-white bg-white shadow-[0_6px_12px_rgba(0,0,0,0.45)]" aria-label={t('Change photo')}>
            {/* no border in Undercover: the photo sits in its polaroid, and a border covered it. Your border is untouched and shows everywhere else */}
            <Avatar index={prefs.avatar} photo={prefs.photo} size={78} ring={false} />
            <span className="absolute inset-x-0 -bottom-[19px] text-center text-[10px] uppercase tracking-wider text-[#1c1816]/70">{t('Photo')} ✎</span>
          </motion.button>
          {prefs.photo ? (
            <button type="button" onClick={() => { setPrefs({ photo: undefined, photoSrc: undefined }); sync(); }} className="text-[11px] text-[#b3161b] underline">{t('Remove photo')}</button>
          ) : (
            <div className="flex gap-1.5">
              <button type="button" onClick={() => shift(-1)} className="h-7 w-7 rounded-full bg-[#1c1816] text-white" aria-label={t('Previous face')}>‹</button>
              <button type="button" onClick={() => shift(1)} className="h-7 w-7 rounded-full bg-[#1c1816] text-white" aria-label={t('Next face')}>›</button>
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-[0.15em] text-[#1c1816]/60">{t('Code name')}</div>
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} className="mt-1 w-full px-2 py-1.5 text-[20px] outline-none" placeholder={t('Your name')} />
          {dirty ? (
            <button type="button" onClick={save} disabled={!name.trim()} className="mt-2 rounded-full bg-[#d01f1f] px-4 py-1 font-['Anton'] text-[15px] uppercase tracking-wide text-white shadow-[0_3px_0_#7a0e0e] disabled:opacity-50">{t('Save')}</button>
          ) : (
            <div className="mt-2 text-[12px] text-[#1c1816]/60">{t('Everyone at the table sees this name.')}</div>
          )}
        </div>
      </div>
      {!dirty && <div className="pointer-events-none absolute -right-2 bottom-3"><Stamp color="#2f7d4f" rotate={-16}>{t('Verified')}</Stamp></div>}
    </motion.div>
  );
}

/** Undercover's front door. */
export function UndercoverHub() {
  const online = useOnline();
  const prefs = usePrefs();
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    if (!prefs.ucIntroSeen) navigate('/undercover/intro');
  }, []);
  useEffect(() => {
    if (ONLINE_AVAILABLE) connect();
  }, []);
  // once our new room exists, switch it to Undercover and go to the lobby
  useEffect(() => {
    if (!creating || !online.room) return;
    if (online.room.gameType !== 'undercover') send({ t: 'setGameType', gameType: 'undercover' });
    navigate('/room');
  }, [creating, online.room?.code]);
  const ready = !!prefs.onboarded && !!prefs.name.trim();
  const canCreate = ready && !creating && (P2P_MODE ? online.status !== 'connecting' : online.status === 'online');
  return (
    <div className="relative min-h-full overflow-hidden pb-10">
      <Tape rotate={-5} className="-mx-10 mt-16" />
      <Tape rotate={3} reverse className="-mx-10 -mt-3 !bg-[#f2b134] opacity-90" size={14} />
      <div className="mx-auto max-w-md px-4 landscape:grid landscape:max-w-5xl landscape:grid-cols-2 landscape:items-start landscape:gap-x-10">
        <div className="relative -mt-[6rem] mb-2 flex items-center justify-between landscape:col-span-2">
          <HomeButton />
          <span className="rounded-full bg-[#efe9df] p-1 shadow-[0_3px_0_rgba(0,0,0,0.3)]"><LangSwitch /></span>
          <HelpButton />
        </div>
        <div>
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }} className="mt-6 flex flex-col items-center text-center">
          <SpyMark size={118} />
          <h1 className="title mt-2 text-[clamp(3rem,15vw,4.4rem)] leading-[0.9] text-[#efe9df]">Undercover</h1>
          <p className="on-felt-muted mt-1 text-[14px]">{t('Who has the other word?')}</p>
        </motion.div>
        <div className="mt-8"><AgentCard /></div>
        {!ready && <p className="on-felt mt-3 text-center text-[13px]">{t('Write your code name and tap Save to play online.')}</p>}
        </div>
        <div className="mt-8 space-y-4 landscape:mt-14">
          {ONLINE_AVAILABLE && (
            <>
              <Button size="lg" className="w-full !py-4 !text-[22px]" disabled={!canCreate} onClick={() => { sfx.click(); setCreating(true); send({ t: 'createRoom', isPublic: false }); }}>
                {creating ? t('Creating room…') : t('Create a room')}
              </Button>
              <Button size="lg" variant="ghost" className="w-full !py-4 !text-[22px]" disabled={!ready} onClick={() => navigate('/undercover/join')}>{t('Join a room')}</Button>
            </>
          )}
          <Button size="lg" variant="ghost" className="w-full !py-4 !text-[22px]" onClick={() => navigate('/undercover/local')}>{t('One phone, pass it around')}</Button>
          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" variant="ghost" className="w-full !py-4 !text-[18px]" onClick={() => navigate('/wish')}>✨ {t('WISH')}</Button>
            <Button size="lg" variant="ghost" className="relative w-full !py-4 !text-[18px]" onClick={() => navigate('/rewards')}>🎁 {t('Rewards')}{claimable() > 0 && <span className="absolute right-3 top-2 h-3 w-3 rounded-full bg-[#d01f1f]" />}</Button>
          </div>
        </div>
        <div className="mt-8 text-center landscape:col-start-2 landscape:mt-4">
          <button type="button" onClick={() => navigate('/menu')} className="on-felt-muted text-[13px] underline underline-offset-4">{t('Switch to Mafia')} →</button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pass & play

type Stage =
  | { k: 'setup' }
  | { k: 'pass'; i: number; shown: boolean }
  | { k: 'round' }
  | { k: 'vote' }
  | { k: 'result' }
  | { k: 'guess' }
  | { k: 'over' };

export function UndercoverLocal() {
  const prefs = usePrefs();
  const [names, setNames] = useState<string[]>(() => [prefs.name || '', '', '', '', '']);
  const [settings, setSettings] = useState<UcSettings>(() => defaultUcSettings(5, 'id'));
  const [game, setGame] = useState<UcState | null>(null);
  const [stage, setStage] = useState<Stage>({ k: 'setup' });
  const [editNames, setEditNames] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [gained, setGained] = useState<Record<string, number>>({});
  const board = useRef<HTMLDivElement>(null);
  const { crack, lampOut } = useTension(stage.k === 'round' && !!game);
  const [, force] = useState(0);
  const rerender = () => force((n) => n + 1);
  const players = names.map((n, i) => n.trim() || `${t('Player')} ${i + 1}`);
  const err = validateUc(settings, players.length);

  const setCount = (n: number) => {
    const c = Math.max(3, Math.min(UC_MAX_PLAYERS, n));
    setNames(Array.from({ length: c }, (_, i) => names[i] ?? ''));
    setSettings((s) => ({ ...s, ...suggestedCounts(c) }));
  };
  const start = () => {
    if (err) return;
    sfx.click();
    const g = createUcGame(players.map((name, i) => ({ id: `u${i}`, name, avatar: (prefs.avatar + i * 5) % 24, photo: i === 0 && name === prefs.name ? prefs.photo : undefined, frame: i === 0 && name === prefs.name ? wornTag() ?? undefined : undefined })), settings, Math.floor(Math.random() * 2 ** 31), Date.now());
    setGame(g);
    setStage({ k: 'pass', i: 0, shown: false });
  };
  const toRound = (g: UcState) => {
    ucAdvance(g, Date.now()); // reveal -> clues
    setStage({ k: 'round' });
    rerender();
  };
  const eliminate = (id: string) => {
    const g = game!;
    const now = Date.now();
    // fast-forward through the spoken clue turns and the table talk
    while (g.phase === 'clues' || g.phase === 'discuss') ucAdvance(g, now);
    for (const p of ucAlive(g)) ucVote(g, p.id, p.id === id ? null : id);
    ucAdvance(g, now); // tally
    sfx.stamp();
    setPick(null);
    setStage({ k: 'result' });
    rerender();
  };
  const finish = (g: UcState) => {
    const coins = rewardGame(`ucl-${g.id}`, !!g.winner?.winners.includes('u0'), { game: 'uc', role: g.players[0]?.role, team: g.winner?.team ?? null, online: false });
    if (coins) setTimeout(() => toast(`${t('+{n} Stardust', { n: coins })} · ${t('+1 {item}', { item: t('Shards of Lup') })}`, 'success'), 2000);
    const pts = ucPoints(g);
    setGained(pts);
    setScores((s) => {
      const out = { ...s };
      for (const [id, n] of Object.entries(pts)) out[id] = (out[id] ?? 0) + n;
      return out;
    });
    setStage({ k: 'over' });
    sfx.stinger(g.winner?.team === 'civilian' ? 'town' : g.winner?.team === 'blank' ? 'neutral' : 'mafia');
  };
  const next = () => {
    const g = game!;
    ucAdvance(g, Date.now());
    if (g.phase === 'guess') setStage({ k: 'guess' });
    else if (g.phase === 'gameOver') finish(g);
    else setStage({ k: 'round' });
    rerender();
  };

  if (stage.k === 'setup' || !game) {
    return (
      <div className="mx-auto max-w-md px-4 pb-10 pt-4">
        <div className="mb-6 flex items-center justify-between">
          <HomeButton to="/undercover" />
          <button type="button" onClick={() => setEditNames(true)} className="flex flex-col items-center gap-0.5">
            <span className="uc-round !h-12 !w-12 bg-[#2f7fd0] text-white"><Icon name="vote" size={20} /></span>
            <span className="text-[12px] text-[#efe9df]">{t('Names')}</span>
          </button>
        </div>
        <UcSettingsForm settings={settings} players={players.length} onPlayers={setCount} onChange={(p) => setSettings((s) => ({ ...s, ...p }))} />
        <Button size="lg" className="mt-8 w-full !py-4 !text-[24px]" disabled={!!err} onClick={start}>{t('Start')}</Button>
        <Modal open={editNames} onClose={() => setEditNames(false)} title={t('Names')}>
          <div className="scrollbar-thin max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            {names.map((n, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-6 text-right text-[13px] opacity-60">{i + 1}</span>
                <input value={n} maxLength={20} placeholder={`${t('Player')} ${i + 1}`} onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} className="min-w-0 flex-1 px-3 py-2 text-[16px] outline-none" />
              </div>
            ))}
          </div>
          <Button className="mt-4 w-full" onClick={() => setEditNames(false)}>{t('Done')}</Button>
        </Modal>
      </div>
    );
  }

  const g = game;
  const alive = ucAlive(g);
  const order = [...g.order.filter((id) => g.players.find((p) => p.id === id)?.alive), ...g.players.filter((p) => !p.alive).map((p) => p.id)];
  const caught = g.players.filter((p) => !p.alive && p.role !== 'civilian').length;
  return (
    <div key={stage.k === 'result' ? `shake-${g.round}` : 'calm'} className={`mx-auto max-w-md px-4 pb-32 pt-4 landscape:max-w-5xl ${stage.k === 'result' ? 'uc-shake' : ''}`}>
      {stage.k === 'round' && <TapeSweep text={t('Clue time')} k={`round-${g.round}`} />}
      {stage.k === 'vote' && <TapeSweep text={t('Elimination')} k={`vote-${g.round}`} />}
      <AnimatePresence>{stage.k === 'round' && <HangingLamp key="lamp" out={lampOut} />}</AnimatePresence>
      {crack && stage.k === 'round' && <GlassCrack k={crack.k} x={crack.x} y={crack.y} />}
      {stage.k === 'over' && <TapeSweep text={t('Case closed')} k="over" />}
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => { if (confirm(t('Quit this game?'))) { setGame(null); setStage({ k: 'setup' }); } }} className="uc-round !h-12 !w-12 bg-[#efe9df] text-[#1c1816]" aria-label={t('Quit this game?')}><Icon name="x" size={20} /></button>
        <span className="chip">{g.round ? t('Round {n}', { n: g.round }) : t('Deal')}</span>
        <HelpButton />
      </div>
      <AnimatePresence mode="wait">
        {stage.k === 'pass' && (() => {
          const p = g.players[stage.i];
          return (
            <motion.div key={`pass-${stage.i}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="space-y-5 pt-4 text-center">
              <div className="flex justify-center"><Suspect p={p} n={stage.i + 1} /></div>
              <div className="title text-[34px] leading-none">{t('Pass to {name}', { name: p.name })}</div>
              <WordFlipCard word={p.word} blank={p.role === 'blank'} onFlip={(o) => o && !stage.shown && setStage({ ...stage, shown: true })} />
              {stage.shown && (
                <Button size="lg" className="w-full !py-4" onClick={() => (stage.i + 1 < g.players.length ? setStage({ k: 'pass', i: stage.i + 1, shown: false }) : toRound(g))}>
                  {stage.i + 1 < g.players.length ? t('Done, pass to {name}', { name: g.players[stage.i + 1].name }) : t('Done, start the clues')}
                </Button>
              )}
            </motion.div>
          );
        })()}

        {(stage.k === 'round' || stage.k === 'vote' || stage.k === 'result') && (
          <motion.div key={`round-${g.round}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <CameraRig focus={pick}>
            <div className="text-center">
              {stage.k === 'round' ? (
                <TypeTitle key="clues" text={t('Clue time')} className="text-[40px] leading-none text-[#7ddc8c]" />
              ) : (
                <TypeTitle key="vote" text={t('Elimination')} className="text-[40px] leading-none text-[#ff6b5e]" />
              )}
              <p className="on-felt-muted mx-auto mt-2 max-w-sm text-[14px] leading-snug">{stage.k === 'round' ? t('Go around in this order. Each player says one clue out loud. Do not say your word!') : t('Discuss, then everyone points at the same time. Tap the player with the most fingers on them.')}</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="paper flex flex-col items-center justify-center px-3 py-2">
                <span className="text-[11px] uppercase tracking-[0.15em] text-[#1c1816]/60">{t('Infiltrators left')}</span>
                <span className="mt-0.5 flex items-center gap-2"><SpyMark size={30} ring="#1c1816" ink="#efe9df" /><span className="font-['Anton'] text-[26px] text-[#1c1816]">{settings.undercovers + settings.blanks - caught}</span></span>
              </div>
              <div className="paper flex flex-col items-center justify-center px-3 py-2 text-center">
                <span className="text-[11px] uppercase tracking-[0.15em] text-[#1c1816]/60">{t('Still in')}</span>
                <span className="font-['Anton'] text-[26px] text-[#1c1816]">{alive.length}</span>
              </div>
            </div>
            <div ref={board} className="relative mt-8">
              <BoardStrings container={board} ids={order.filter((id) => g.players.find((p) => p.id === id)?.alive)} deps={[g.round]} />
              <Scatter seed={`${g.id}-${g.round}`} items={order.map((id, i) => {
                const p = g.players.find((x) => x.id === id)!;
                return { id, node: (
                  <Suspect
                    i={i}
                    p={p}
                    n={p.alive && stage.k === 'round' ? i + 1 : undefined}
                    active={pick === id}
                    dim={stage.k === 'vote' && !p.alive}
                    note={p.alive ? '' : t(UC_ROLE[p.role].name)}
                    out={p.alive ? undefined : true}
                    mark={p.alive ? undefined : p.role === 'civilian' ? 'x' : 'circle'}
                    onClick={p.alive && stage.k === 'vote' ? () => { sfx.select(); setPick(id); } : undefined}
                  />
                ) };
              })} />
            </div>
            </CameraRig>
          </motion.div>
        )}

        {stage.k === 'guess' && (
          <GuessLocal g={g} onDone={(text) => { ucGuess(g, g.lastOut!.playerId!, text, Date.now()); if (g.phase === 'gameOver') { finish(g); rerender(); } else next(); }} />
        )}

        {stage.k === 'over' && (
          <motion.div key="over" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 pt-2">
            <Tape text={`${t('Case closed')} · `} rotate={-3} className="-mx-8" size={22} />
            <div className="text-center">
              <div className="title text-[44px] leading-none">{g.winner?.team === 'civilian' ? t('The civilians win') : g.winner?.team === 'blank' ? t('Mr. White wins') : t('The infiltrators win')}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="paper -rotate-2 p-3 text-center"><div className="text-[11px] uppercase tracking-[0.2em] opacity-60">{t('Civilians')}</div><div className="font-['Anton'] text-[28px] uppercase leading-tight text-[#2f7fd0]">{g.words.civilian}</div></div>
              <div className="paper rotate-2 p-3 text-center"><div className="text-[11px] uppercase tracking-[0.2em] opacity-60">Undercover</div><div className="font-['Anton'] text-[28px] uppercase leading-tight text-[#d01f1f]">{g.words.undercover}</div></div>
            </div>
            <Scoreboard rows={[...g.players].sort((x, y) => (scores[y.id] ?? 0) - (scores[x.id] ?? 0) || (gained[y.id] ?? 0) - (gained[x.id] ?? 0))} points={gained} total={(id) => scores[id] ?? 0} />
            <div className="grid grid-cols-2 gap-3">
              <Button size="lg" className="!py-4" onClick={start}>{t('Play again')}</Button>
              <Button size="lg" variant="ghost" className="!py-4" onClick={() => { setGame(null); setScores({}); setGained({}); setStage({ k: 'setup' }); }}>{t('Change players')}</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {(stage.k === 'round' || stage.k === 'vote') && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-4 pb-5 pt-3 landscape:max-w-xl" style={{ background: 'linear-gradient(transparent, rgba(8,4,2,0.75) 45%)' }}>
          {stage.k === 'round' ? (
            <Button size="lg" className="w-full !py-4 !text-[22px]" onClick={() => { sfx.gavel(); setStage({ k: 'vote' }); }}>{t('Go to voting')}</Button>
          ) : (
            <Button size="lg" variant="ghost" className="w-full !py-3.5" onClick={() => setStage({ k: 'round' })}>{t('Back to the discussion')}</Button>
          )}
        </div>
      )}

      {stage.k === 'result' && g.lastOut?.playerId && (() => {
        const p = g.players.find((x) => x.id === g.lastOut!.playerId)!;
        const role = g.lastOut!.role!;
        return (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 px-6">
            <motion.div initial={{ y: 60, rotate: 6, opacity: 0 }} animate={{ y: 0, rotate: -3, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} className="paper w-full max-w-xs p-4 pb-5 text-center">
              <div className="text-[12px] uppercase tracking-[0.2em] opacity-60">{t('Wanted')}</div>
              <div className="mt-3 flex justify-center"><Suspect p={p} big out mark={role === 'civilian' ? 'x' : 'circle'} /></div>
              <div className="mt-3"><Stamp color={UC_ROLE[role].color} rotate={-8} className="!text-[24px]">{t(UC_ROLE[role].name)}</Stamp></div>
              <p className="mt-3 text-[13px] opacity-70">{t(UC_ROLE[role].blurb)}</p>
              <Button size="lg" className="mt-4 w-full" onClick={next}>{role === 'blank' ? t('Let Mr. White guess') : t('Continue')}</Button>
            </motion.div>
          </div>
        );
      })()}

      <UcConfirm open={!!pick} title={t('Eliminate {name}?', { name: g.players.find((p) => p.id === pick)?.name ?? '' })} who={g.players.find((p) => p.id === pick)} yes={t('Vote out')} no={t('Cancel')} onNo={() => setPick(null)} onYes={() => pick && eliminate(pick)} />
    </div>
  );
}

function GuessLocal({ g, onDone }: { g: UcState; onDone: (text: string) => void }) {
  const p = g.players.find((x) => x.id === g.lastOut?.playerId)!;
  const [text, setText] = useState('');
  return (
    <motion.div key="guess" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 pt-6 text-center">
      <div className="flex justify-center"><SpyMark size={100} /></div>
      <div className="title text-[34px] leading-none">{t('Pass to {name}', { name: p.name })}</div>
      <p className="on-felt-muted text-[14px]">{t('You were Mr. White. Guess the civilians’ word exactly and you win alone.')}</p>
      <form className="paper flex gap-2 p-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) onDone(text); }}>
        <input autoFocus type="password" value={text} onChange={(e) => setText(e.target.value)} maxLength={40} placeholder={t('The civilians’ word…')} className="min-w-0 flex-1 px-3 py-2.5 text-[17px] outline-none" />
        <Button type="submit" disabled={!text.trim()}>{t('Guess')}</Button>
      </form>
    </motion.div>
  );
}
