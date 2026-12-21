import { useEffect, useMemo, useState } from 'react';
import { myFrame } from '../lib/cosmetics';
import { motion } from 'framer-motion';
import { Avatar, AVATARS } from '../components/Avatar';
import { Button, Modal, Page } from '../components/ui';
import { Icon } from '../components/Icon';
import { usePrefs, setPrefs, getPrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { connect, useOnline, send } from '../online/socket';
import { hasLocalGame, useLocalGame } from '../local/localGame';
import { sfx } from '../lib/audio';
import { claimable } from '../lib/progress';
import { t } from '../lib/i18n';
import { LangSwitch } from '../components/LangSwitch';
import { GAME_VERSION, VERSION_LABEL } from '../../shared/protocol';
import { ResidentCard } from '../components/ResidentCard';
import { ROOMS_AVAILABLE as ONLINE_AVAILABLE, SERVER_AVAILABLE, P2P_MODE } from '../lib/env';

interface Command {
  icon: string;
  title: string;
  desc: string;
  run: () => void;
  disabled?: boolean;
  hot?: boolean;
  /** the big tiles at the top: ways to start a game */
  main?: boolean;
}

/** The clock in the corner, ticking on its own: as a hook in MainMenu it redrew the whole menu every second. */
function Clock() {
  const [t, setT] = useState(() => new Date());
  useEffect(() => {
    const i = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(i);
  }, []);
  return <>{t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</>;
}

export function MainMenu() {
  const prefs = usePrefs();
  const online = useOnline();
  const local = useLocalGame();
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(prefs.name);
  const [focus, setFocus] = useState(0);
  useEffect(() => connect(), []);
  const resumable = !!local && hasLocalGame();

  const commands = useMemo<Command[]>(() => {
    const list: Command[] = [];
    if (resumable) list.push({ icon: 'device', title: 'Resume local game', desc: `Day ${local!.state.day} · ${local!.state.players.length} players · saved on this device`, run: () => navigate('/local/play'), hot: true, main: true });
    if (ONLINE_AVAILABLE) {
      list.push(
        { icon: 'house', title: 'Create room', desc: P2P_MODE ? 'Host a private room on this device. Friends join with the code.' : 'Host a private or public room. 4–15 players.', run: () => navigate('/create'), hot: !resumable, main: true },
        { icon: 'key', title: 'Join room', desc: 'Enter a five-character room code.', run: () => navigate('/join'), main: true },
        ...(SERVER_AVAILABLE ? [{ icon: 'bolt', title: 'Quick match', desc: 'Drop into a public lobby.', run: () => { send({ t: 'quickJoin' }); navigate('/room'); }, disabled: online.status !== 'online', main: true } ] : [])
      );
    }
    list.push(
      { icon: resumable ? 'new' : 'device', title: resumable ? 'New local game' : 'Local pass & play', desc: 'One device, 4–36 players, no connection needed.', run: () => navigate('/local'), hot: !ONLINE_AVAILABLE && !resumable, main: true },
      { icon: 'flag', title: 'Rewards', desc: 'Login streak, daily missions and achievements.', run: () => navigate('/rewards'), hot: claimable() > 0 },
      { icon: 'crown', title: 'WISH & skins', desc: 'Wish for frames and skins for every game. Sign in to keep them.', run: () => navigate('/wish'), hot: false },
      { icon: 'eye', title: 'Switch to Undercover', desc: 'The other game: secret words, find who has a different one.', run: () => navigate('/undercover'), hot: false },
      { icon: 'bolt', title: 'Practice vs bots', desc: 'Learn the game alone against bots.', run: () => navigate('/practice'), main: true },
      { icon: 'chart', title: 'Statistics', desc: 'Win rates, roles played, match history.', run: () => navigate('/stats') },
      { icon: 'book', title: 'How to play', desc: 'Every role in detail, and playing together.', run: () => navigate('/intro') },
      { icon: 'gear', title: 'Settings', desc: 'Profile, colour profile, sound.', run: () => navigate('/settings') }
    );
    // ways to play first, then everything else; the numbers follow this order
    return [...list.filter((c) => c.main), ...list.filter((c) => !c.main)];
  }, [resumable, online.status, local?.state.day]);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (edit || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const n = Number(e.key);
      if (n >= 1 && n <= commands.length) {
        const c = commands[n - 1];
        if (!c.disabled) { sfx.click(); c.run(); }
      } else if (e.key === 'ArrowDown') { e.preventDefault(); setFocus((f) => (f + 1) % commands.length); sfx.hover(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setFocus((f) => (f - 1 + commands.length) % commands.length); sfx.hover(); }
      else if (e.key === 'Enter' && !commands[focus]?.disabled) { sfx.click(); commands[focus]?.run(); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [commands, focus, edit]);

  const statusText = !ONLINE_AVAILABLE ? t('LOCAL TERMINAL') : P2P_MODE ? t('PEER LINK READY') : online.status === 'online' ? t('CHANNEL SECURE') : online.status === 'connecting' ? t('CONNECTING') : t('OFFLINE · LOCAL ONLY');
  const statusColor = !ONLINE_AVAILABLE || online.status === 'online' ? 'text-accent2' : online.status === 'connecting' ? 'text-amber-300' : 'text-muted';

  const indexed = commands.map((c, i) => ({ c, i }));
  const main = indexed.filter((x) => x.c.main);
  const more = indexed.filter((x) => !x.c.main);
  const tile = (c: Command, i: number, big: boolean) => {
    const active = focus === i;
    return (
      <motion.button
        key={c.title}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.04 * i, duration: 0.2 }}
        disabled={c.disabled}
        onMouseEnter={() => setFocus(i)}
        onFocus={() => setFocus(i)}
        onClick={() => { sfx.click(); c.run(); }}
        className={`group relative flex flex-col border text-left transition-colors disabled:opacity-35 ${big ? 'min-h-[7.5rem] justify-between p-3 sm:min-h-[9.5rem] sm:p-4' : 'gap-1 p-3'} ${active ? 'border-accent bg-accent text-ink' : c.hot ? 'border-accent/60 bg-accent/[0.06] text-fg' : 'border-line/70 bg-ink/40 text-fg/90 hover:border-accent/60'}`}
      >
        <span className="flex items-start justify-between gap-2">
          <span className={`font-mono text-[11px] font-bold ${active ? 'text-ink' : 'text-accent'}`}>{String(i + 1).padStart(2, '0')}</span>
          <Icon name={c.icon} size={big ? 22 : 18} className={active ? 'text-ink' : 'text-muted group-hover:text-accent'} />
        </span>
        <span className="min-w-0">
          <span className={`title block leading-[0.95] ${big ? 'text-[1.45rem] sm:text-[2rem]' : 'text-[1.1rem] sm:text-[1.3rem]'}`}>{t(c.title)}</span>
          {c.hot && !active && big && <span className="mt-1 block text-[10px] font-bold tracking-[0.2em] text-accent">{'● '}{t('ready')}</span>}
          <span className={`mt-1 text-[11px] leading-snug sm:text-[12px] ${big ? 'line-clamp-2' : 'hidden truncate sm:block'} ${active ? 'text-ink/75' : 'text-muted'}`}>{t(c.desc)}</span>
        </span>
      </motion.button>
    );
  };
  const card = (
    <button onClick={() => { sfx.click(); setName(prefs.name); setEdit(true); }} className="glass group flex w-full items-center gap-4 p-4 text-left transition hover:border-accent/70">
      <Avatar index={prefs.avatar} photo={prefs.photo} frame={myFrame()} size={52} />
      <div className="min-w-0 flex-1">
        <div className="label">{t("Resident card")}</div>
        <div className="title mt-1 truncate text-3xl">{prefs.name}</div>
        <div className="mt-1 text-[11px] uppercase tracking-wider text-muted">{online.username ? t(`Account · ${online.username}`) : t('Guest profile')}</div>
      </div>
      <span className="text-[11px] font-bold uppercase tracking-wider text-muted group-hover:text-accent">{t("Edit")}</span>
    </button>
  );
  const notice = P2P_MODE ? (
    <div className="mt-3 border border-line/70 bg-ink/50 p-4 text-[12px] leading-relaxed text-muted">
      <span className="font-bold text-fg">{t('Notice.')}</span> {t('Rooms run on the host’s device. The host keeps the game open and the screen on; everyone needs internet to connect. Works best on the same Wi-Fi.')}
    </div>
  ) : !ONLINE_AVAILABLE ? (
    <div className="mt-3 border border-line/70 bg-ink/50 p-4 text-[12px] leading-relaxed text-muted">
      <span className="font-bold text-fg">{t("Notice.")}</span> {t("This edition runs on one device: pass it around the table. Online rooms across devices need the Nightfall game server. Run it from the project with")} <span className="text-fg">{t("npm run dev")}</span>.
    </div>
  ) : null;

  return (
    <Page wide>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
        <span className="flex items-center gap-3">
          <button type="button" data-edge="left" onClick={() => { sfx.click(); navigate('/'); }} className="inline-flex items-center gap-1.5 border border-line px-2 py-1 text-fg hover:border-accent hover:text-accent"><Icon name="back" size={12} /> {t('Choose game')}</button>
          <span className="hidden sm:inline"><span className="text-accent">■</span> {t("Nightfalls terminal")}</span>
        </span>
        <span className="flex items-center gap-3"><LangSwitch /><span className="tabular-nums"><Clock /> · <span className={statusColor}>{statusText}</span> · v{VERSION_LABEL}</span></span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-x-12">
        {/* left: the title, who you are, and the notice; it stays put while the commands scroll on a big screen */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
          <div>
            <div className="title text-[clamp(1.15rem,3.2vw,1.9rem)] leading-none tracking-[0.18em] text-fg/80">NIGHTFALLS<span className="text-accent">;</span></div>
            <h1 className="title glitch text-glow mt-1 text-[clamp(4.2rem,15vw,8.5rem)] leading-[0.82]">MAFIA</h1>
            <p className="mt-3 hidden max-w-md text-[13px] leading-relaxed text-muted lg:block">{t("Select a command. Use the number keys or arrows and Enter.")}</p>
          </div>
          {!prefs.introSeen && (
            <button onClick={() => navigate('/intro')} className="inline-flex items-center gap-2 self-start border border-accent/70 bg-accent/10 px-3 py-2 text-[12px] font-bold uppercase tracking-wider text-accent">
              <Icon name="book" size={14} /> {t('New here? Learn the game in 1 minute')}
            </button>
          )}
          {online.room && (
            <button onClick={() => navigate('/room')} className="flex items-center justify-between gap-3 border border-accent bg-accent/10 p-4 text-left">
              <div>
                <div className="text-[13px] font-bold uppercase tracking-wider">Room #{online.room.code}</div>
                <div className="text-[11px] text-muted">{online.room.status === 'playing' ? t('Game in progress') : t(`${online.room.players.length} players in the lobby`)}</div>
              </div>
              <span className="btn-primary !px-3 !py-1.5 !text-[11px]">{t("Return")}</span>
            </button>
          )}
          <div className="hidden lg:block">{card}{notice}</div>
        </div>

        {/* right: ways to play as big tiles, then the rest as small ones */}
        <nav aria-label="Main menu" className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            {main.map(({ c, i }) => tile(c, i, true))}
          </div>
          <div>
            <div className="label mb-2">{t('More')}</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {more.map(({ c, i }) => tile(c, i, false))}
            </div>
          </div>
        </nav>

        <div className="lg:hidden">{card}{notice}</div>
      </div>

      <Modal open={edit} onClose={() => setEdit(false)} title={t("Resident card")}>
        <div className="scrollbar-thin max-h-[78vh] overflow-y-auto pr-1">
          <ResidentCard />
          <Button className="mt-3 w-full" onClick={() => { setPrefs({ onboarded: true }); setEdit(false); }}>{t('Done')}</Button>
        </div>
      </Modal>
    </Page>
  );
}
