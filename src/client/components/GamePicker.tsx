import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Group, IOS, Row, Sheet } from './ios';
import { send, useOnline } from '../online/socket';
import { t } from '../lib/i18n';
import type { GameType } from '../../shared/protocol';

/* Every room can switch to any game, from any lobby: the host picks, everyone follows. */
export const ROOM_GAMES: { id: GameType; name: string; icon: string; tint: string; who: string; max?: number; min: number }[] = [
  { id: 'mafia', name: 'Mafia', icon: '🎩', tint: '#ff453a', who: 'Secret roles, nights and votes. 4+ players.', min: 4 },
  { id: 'undercover', name: 'Undercover', icon: '👁️', tint: '#ff9f0a', who: 'Secret words: find who has a different one. 3+ players.', min: 3 },
  { id: 'coldcase', name: 'Cold Case', icon: '🗂️', tint: '#64d2ff', who: 'Ask anything, they answer yes or no. 2+ players.', min: 2 },
  { id: 'sketch', name: 'Sketch Artist', icon: '✏️', tint: '#ff9f5a', who: 'One draws, the rest race to guess. 2+ players.', min: 2 },
  { id: 'deepcover', name: 'Deep Cover', icon: '🌙', tint: '#9db8ff', who: 'Rare answers fly highest. 2–6 players.', min: 2, max: 6 },
  { id: 'profiler', name: 'Profiler', icon: '🔎', tint: '#e8b45a', who: 'Five clues, one suspect, everyone at once. 2–8 players.', min: 2, max: 8 },
  { id: 'cipher', name: 'Night Cipher', icon: '🩸', tint: '#c8141f', who: 'One board, one candle, everyone racing for words. 2–8 players.', min: 2, max: 8 }
];

/** A row in the lobby showing the current game; the host taps it to switch. */
/** The room's game, and (for the host) a way to switch it. `square`: a small square switch for the top of a lobby. */
export function GamePickerRow({ tint, square }: { tint: string; square?: boolean }) {
  const online = useOnline();
  const room = online.room!;
  const isHost = room.hostId === online.guestId;
  const [open, setOpen] = useState(false);
  const cur = ROOM_GAMES.find((g) => g.id === room.gameType) ?? ROOM_GAMES[0];
  const players = room.players.length;
  return (
    <>
      {square ? (
        <button id="switch-game" type="button" aria-label={t('Switch game')} disabled={!isHost} onClick={() => setOpen(true)} className="flex h-[58px] w-[58px] flex-col items-center justify-center rounded-[14px] transition-transform active:scale-95 disabled:cursor-default" style={{ background: `${cur.tint}26`, boxShadow: `0 0 0 1px ${cur.tint}55 inset` }}>
          <span className="text-[22px] leading-none">{cur.icon}</span>
          {isHost && <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.08em]" style={{ color: IOS.label2 }}>{t('Change')}</span>}
        </button>
      ) : (
        <Group header={t('Game')} footer={isHost ? t('You can switch the room to another game at any time in the lobby.') : t('Only the host can change these.')}>
          <Row id="switch-game" icon={cur.icon} iconBg={`${cur.tint}33`} title={t(cur.name)} subtitle={t(cur.who)} value={isHost ? t('Change') : undefined} tint={isHost ? undefined : undefined} onClick={isHost ? () => setOpen(true) : undefined} />
        </Group>
      )}
      <AnimatePresence>
        {open && (
          <Sheet open onClose={() => setOpen(false)} title={t('Switch game')}>
            <Group>
              {ROOM_GAMES.map((g) => {
                const tooMany = !!g.max && players > g.max;
                return (
                  <Row key={g.id} id={`pick-${g.id}`} icon={g.icon} iconBg={`${g.tint}33`} title={<span style={{ color: tooMany ? IOS.label3 : undefined }}>{t(g.name)}</span>} subtitle={tooMany ? t('Too many players for this game ({n} max)', { n: g.max! }) : t(g.who)} value={g.id === room.gameType ? <span style={{ color: tint }}>✓</span> : undefined}
                    onClick={tooMany || g.id === room.gameType ? undefined : () => { send({ t: 'setGameType', gameType: g.id }); setOpen(false); }} />
                );
              })}
            </Group>
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}
