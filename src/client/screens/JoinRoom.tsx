import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { connect, send, useOnline } from '../online/socket';
import { t } from '../lib/i18n';
import { P2P_MODE } from '../lib/env';
import { canUsePeerRooms } from '../online/p2p';
import { PeerWarning } from '../components/PeerWarning';
import { THEMES } from '../lib/themes';
import { usePrefs, setPrefs } from '../lib/prefs';
import { Group, IOS, IosButton, IosPage, NavBar, Row, SPRING } from '../components/ios';
import { sfx } from '../lib/audio';

/* ============================================================ joining a room
 * One screen for every game: five boxes for the code (they fill as you type or paste), your name,
 * and Join. The game is whatever the host picked; the room takes you there. */
export function JoinRoom({ initialCode, back = '/' }: { initialCode?: string; back?: string }) {
  const online = useOnline();
  const prefs = usePrefs();
  const [code, setCode] = useState((initialCode ?? '').toUpperCase().slice(0, 5));
  const [name, setName] = useState(prefs.name);
  const [triedAt, setTriedAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!triedAt) return; const i = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(i); }, [triedAt]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    connect();
    if (P2P_MODE) return;
    const id = setInterval(() => online.status === 'online' && send({ t: 'listRooms' }), 3000);
    if (online.status === 'online') send({ t: 'listRooms' });
    return () => clearInterval(id);
  }, [online.status]);
  useEffect(() => { if (online.room) navigate('/room'); }, [online.room?.code]);
  const busy = P2P_MODE ? online.status === 'connecting' : online.status !== 'online';
  const join = (c: string) => {
    if (name.trim()) setPrefs({ name: name.trim().slice(0, 20), onboarded: true });
    setTriedAt(Date.now()); setNow(Date.now());
    send({ t: 'joinRoom', code: c.trim().toUpperCase() });
  };
  // waiting for the host to answer; give up the animation after 20 s so a wrong code does not spin forever
  const waiting = !!triedAt && !online.room && now - triedAt < 20000;
  const noAnswer = !!triedAt && !online.room && !waiting;
  const linking = busy || waiting;
  return (
    <div className="relative min-h-[100dvh]" style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(10,132,255,0.18), transparent 70%), linear-gradient(180deg, #05060c, #000 70%)' }}>
      <IosPage>
        <NavBar back={back} backLabel={t('Back')} />
        <div className="mx-auto flex min-h-[calc(100dvh-96px)] max-w-[420px] flex-col justify-center pb-16">
          <div className="text-center">
            <h1 className="text-[34px] font-bold leading-[41px] tracking-[-0.025em]" style={{ fontFamily: IOS.display }}>{t('Join a room')}</h1>
            <p className="mt-1 text-[15px] leading-5" style={{ color: IOS.label2 }}>{t('Ask the host for the five-letter code on their screen.')}</p>
          </div>
          {P2P_MODE && !canUsePeerRooms() && <div className="mt-3"><PeerWarning /></div>}
          <form className="mt-7" onSubmit={(e) => { e.preventDefault(); if (code.length === 5 && !linking) join(code); }}>
            {/* five boxes, one real input underneath; while connecting a light runs across them */}
            <label className="relative mx-auto flex max-w-[360px] justify-between gap-2" onClick={() => input.current?.focus()}>
              {Array.from({ length: 5 }, (_, k) => {
                const ch = code[k] ?? '';
                const on = !linking && k === Math.min(code.length, 4);
                return (
                  <motion.span key={k} animate={linking ? { y: [0, -7, 0], boxShadow: ['0 0 0 0px rgba(10,132,255,0)', '0 0 0 2px rgba(10,132,255,0.9) inset', '0 0 0 0px rgba(10,132,255,0)'] } : { scale: ch ? [1.08, 1] : 1, y: 0 }} transition={linking ? { duration: 1.1, repeat: Infinity, delay: k * 0.12, ease: 'easeInOut' } : SPRING} className="flex h-[64px] flex-1 items-center justify-center rounded-[14px] text-[30px] font-bold" style={{ fontFamily: IOS.rounded, background: IOS.fill, boxShadow: on ? '0 0 0 2px #0a84ff inset' : undefined, color: IOS.label }}>{ch}</motion.span>
                );
              })}
              <input ref={input} id="join-code" aria-label={t('Room code')} value={code} autoFocus maxLength={5} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)); setTriedAt(0); sfx.select(); }} className="absolute inset-0 h-full w-full cursor-text opacity-0" />
            </label>
            <AnimatePresence mode="wait">
              {linking ? <Linking key="link" waiting={waiting} /> : (
                <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                  <Group header={t('Your name')}>
                    <div className="px-4"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} aria-label={t('Your name')} className="h-11 w-full bg-transparent text-[17px] outline-none" style={{ color: IOS.label }} /></div>
                  </Group>
                  <IosButton submit className="mt-6 w-full" disabled={code.length !== 5 || !name.trim()}>{t('Join')}</IosButton>
                  {noAnswer && <p className="mt-3 text-center text-[13px]" style={{ color: '#ff9f0a' }}>{t('No answer from the host. Check the code, and that the host has the game open, then try again.')}</p>}
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>
        {!P2P_MODE && (
          <Group header={t('Public lobbies')} footer={online.rooms.length === 0 ? (online.status === 'online' ? t('No public lobbies right now. Start one with Quick match.') : t('Connecting…')) : undefined}>
            <Row icon="⚡" iconBg="#ff9f0a" title={t('Quick match')} onClick={() => send({ t: 'quickJoin' })} />
            {online.rooms.map((r) => <Row key={r.code} title={`${r.hostName} · #${r.code}`} subtitle={THEMES.find((x) => x.id === r.theme)?.name ?? r.theme} value={`${r.players}/${r.maxPlayers}`} onClick={() => join(r.code)} />)}
          </Group>
        )}
      </IosPage>
    </div>
  );
}

/** While connecting: your phone and the host's, with signals travelling between them, and a line that changes as time passes. */
function Linking({ waiting }: { waiting: boolean }) {
  const steps = waiting ? ['Calling the host…', 'Knocking on the door…', 'Waiting for the host to answer…'] : ['Getting ready…', 'Finding the network…'];
  const [k, setK] = useState(0);
  useEffect(() => { const i = setInterval(() => setK((x) => x + 1), 1800); return () => clearInterval(i); }, []);
  const phone = (label: string, glow: boolean) => (
    <div className="flex flex-col items-center gap-1.5">
      <motion.div className="relative flex h-14 w-9 items-center justify-center rounded-[10px] border-2" style={{ borderColor: glow ? '#0a84ff' : 'rgba(235,235,245,0.5)' }} animate={glow ? { boxShadow: ['0 0 0px #0a84ff', '0 0 18px #0a84ff', '0 0 0px #0a84ff'] } : {}} transition={{ duration: 1.6, repeat: Infinity }}>
        <span className="absolute top-1 h-[3px] w-3 rounded-full" style={{ background: 'rgba(235,235,245,0.4)' }} />
        <span className="h-2 w-2 rounded-full" style={{ background: glow ? '#0a84ff' : 'rgba(235,235,245,0.5)' }} />
      </motion.div>
      <span className="text-[11px]" style={{ color: IOS.label2 }}>{label}</span>
    </div>
  );
  return (
    <motion.div data-connecting initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-8 flex flex-col items-center">
      <div className="flex items-center gap-3">
        {phone(t('You'), true)}
        <div className="relative h-14 w-36 overflow-hidden">
          <div className="absolute inset-x-0 top-1/2 h-px" style={{ background: 'repeating-linear-gradient(90deg, rgba(235,235,245,0.25) 0 4px, transparent 4px 9px)' }} />
          {[0, 1, 2].map((i) => (
            <motion.span key={i} className="absolute top-1/2 -mt-[5px] h-[10px] w-[10px] rounded-full" style={{ background: '#0a84ff', boxShadow: '0 0 10px #0a84ff' }} initial={{ x: -10, opacity: 0 }} animate={{ x: [-10, 144], opacity: [0, 1, 1, 0] }} transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.5, ease: 'easeInOut' }} />
          ))}
        </div>
        <div className="relative">
          {[0, 1].map((i) => <motion.span key={i} className="absolute left-1/2 top-7 -ml-7 -mt-7 h-14 w-14 rounded-full border" style={{ borderColor: '#30d158' }} animate={{ scale: [0.6, 1.6], opacity: [0.7, 0] }} transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.9 }} />)}
          {phone(t('Host'), false)}
        </div>
      </div>
      <div className="relative mt-4 h-5 w-full overflow-hidden text-center text-[14px] font-medium" style={{ color: IOS.label }}>
        <AnimatePresence mode="wait">
          <motion.span key={k % steps.length} className="absolute inset-0" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.25 }}>{t(steps[k % steps.length])}</motion.span>
        </AnimatePresence>
      </div>
      <div className="mt-3 h-1 w-40 overflow-hidden rounded-full" style={{ background: 'rgba(118,118,128,0.24)' }}>
        <motion.div className="h-full w-1/3 rounded-full" style={{ background: '#0a84ff' }} animate={{ x: ['-100%', '300%'] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }} />
      </div>
    </motion.div>
  );
}
