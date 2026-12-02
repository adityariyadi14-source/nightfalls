import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { navigate } from '../lib/router';
import { connect, send, useOnline } from '../online/socket';
import { t } from '../lib/i18n';
import { P2P_MODE } from '../lib/env';
import { canUsePeerRooms } from '../online/p2p';
import { PeerWarning } from '../components/PeerWarning';
import { THEMES } from '../lib/themes';
import { usePrefs, setPrefs } from '../lib/prefs';
import { Group, IOS, IosButton, IosPage, LargeTitle, NavBar, Row, SPRING } from '../components/ios';
import { sfx } from '../lib/audio';

/* ============================================================ joining a room
 * One screen for every game: five boxes for the code (they fill as you type or paste), your name,
 * and Join. The game is whatever the host picked; the room takes you there. */
export function JoinRoom({ initialCode, back = '/' }: { initialCode?: string; back?: string }) {
  const online = useOnline();
  const prefs = usePrefs();
  const [code, setCode] = useState((initialCode ?? '').toUpperCase().slice(0, 5));
  const [name, setName] = useState(prefs.name);
  const [tried, setTried] = useState(false);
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
    setTried(true);
    send({ t: 'joinRoom', code: c.trim().toUpperCase() });
  };
  return (
    <div className="relative min-h-full" style={{ background: 'radial-gradient(80% 50% at 50% 0%, rgba(10,132,255,0.18), transparent 70%), linear-gradient(180deg, #05060c, #000 70%)' }}>
      <IosPage>
        <NavBar back={back} backLabel={t('Back')} />
        <LargeTitle sub={t('Ask the host for the five-letter code on their screen.')}>{t('Join a room')}</LargeTitle>
        {P2P_MODE && !canUsePeerRooms() && <div className="mt-3"><PeerWarning /></div>}
        <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (code.length === 5) join(code); }}>
          {/* five boxes, one real input underneath */}
          <label className="relative mx-auto flex max-w-[360px] justify-between gap-2" onClick={() => input.current?.focus()}>
            {Array.from({ length: 5 }, (_, k) => {
              const ch = code[k] ?? '';
              const on = k === Math.min(code.length, 4);
              return (
                <motion.span key={k} animate={{ scale: ch ? [1.08, 1] : 1 }} transition={SPRING} className="flex h-[64px] flex-1 items-center justify-center rounded-[14px] text-[30px] font-bold" style={{ fontFamily: IOS.rounded, background: IOS.fill, boxShadow: on ? '0 0 0 2px #0a84ff inset' : undefined, color: IOS.label }}>{ch}</motion.span>
              );
            })}
            <input ref={input} id="join-code" aria-label={t('Room code')} value={code} autoFocus maxLength={5} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)); sfx.select(); }} className="absolute inset-0 h-full w-full cursor-text opacity-0" />
          </label>
          <Group header={t('Your name')}>
            <div className="px-4"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} aria-label={t('Your name')} className="h-11 w-full bg-transparent text-[17px] outline-none" style={{ color: IOS.label }} /></div>
          </Group>
          <IosButton submit className="mt-6 w-full" disabled={code.length !== 5 || busy || !name.trim()}>{busy ? t('Connecting…') : t('Join')}</IosButton>
          {tried && !online.room && !busy && <p className="mt-3 text-center text-[13px]" style={{ color: IOS.label2 }}>{t('Connecting to the host…')}</p>}
        </form>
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
