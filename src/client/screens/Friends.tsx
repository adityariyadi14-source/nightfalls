import { useEffect, useState, type ReactNode } from 'react';
import { openProfile } from '../components/PlayerProfile';
import { AnimatePresence, motion } from 'framer-motion';
import { IosPage, NavBar, IOS } from '../components/ios';
import { Avatar } from '../components/Avatar';
import { acceptRequest, addFriend, addFriendByCode, cancelRequest, declineRequest, dismissAccepted, dismissInvite, dismissRequest, hasSent, isFriend, myFid, pingAll, removeFriend, sendInvite, useFriendNet, useFriends, ping, friendToast } from '../lib/friends';
import { usePrefs } from '../lib/prefs';
import type { Friend } from '../lib/prefs';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* ============================================================ friends
 * Your friend code, your friends (online now, in which room), everyone you played with recently, and a
 * friend's card with their frame on. The invite card pops up wherever you are. */

const GAME_NAME: Record<string, string> = { mafia: 'Mafia', undercover: 'Undercover', coldcase: 'Cold Case', sketch: 'Sketch Artist', deepcover: 'Deep Cover', alibi: 'Alibi' };
function ago(ms: number) {
  if (!ms) return t('not met yet');
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 1) return t('just now');
  if (m < 60) return t('{n} min ago', { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t('{n} h ago', { n: h });
  return t('{n} days ago', { n: Math.floor(h / 24) });
}

/** Requests waiting for my answer, and the ones I sent that are not answered yet. */
function Requests() {
  const p = usePrefs();
  const incoming = p.friendRequests ?? [];
  const sent = p.sentRequests ?? [];
  if (!incoming.length && !sent.length) return null;
  const row = (f: Friend, i: number, right: ReactNode, sub: string) => (
    <div key={f.fid} className="flex items-center gap-3 px-4 py-2.5" style={{ borderTop: i ? `0.5px solid ${IOS.sep}` : undefined }}>
      <Avatar index={f.avatar} photo={f.photo} frame={f.frame} size={40} ring={false} />
      <div className="min-w-0 flex-1"><div className="truncate text-[16px]">{f.name}</div><div className="truncate text-[12px]" style={{ color: IOS.label2 }}>{sub}</div></div>
      {right}
    </div>
  );
  return (
    <>
      {incoming.length > 0 && (
        <>
          <div className="mt-5 px-1 text-[13px] uppercase tracking-[0.04em]" style={{ color: IOS.label2 }}>{t('Friend requests')} · {incoming.length}</div>
          <div data-requests className="mt-1.5 overflow-hidden rounded-[12px]" style={{ background: IOS.cell }}>
            {incoming.map((f, i) => row(f, i, (
              <div className="flex shrink-0 gap-1.5">
                <button type="button" data-decline={f.fid} onClick={() => { sfx.click(); declineRequest(f.fid); }} className="rounded-full px-3 py-1.5 text-[14px] font-semibold" style={{ background: IOS.fill2, color: IOS.label2 }}>{t('Decline')}</button>
                <button type="button" data-accept={f.fid} onClick={() => { acceptRequest(f.fid); sfx.success(); toast(t('Friend added'), 'success'); }} className="rounded-full px-3 py-1.5 text-[14px] font-semibold text-black" style={{ background: '#30d158' }}>{t('Accept')}</button>
              </div>
            ), t('wants to be your friend')))}
          </div>
        </>
      )}
      {sent.length > 0 && (
        <>
          <div className="mt-5 px-1 text-[13px] uppercase tracking-[0.04em]" style={{ color: IOS.label2 }}>{t('Waiting for an answer')} · {sent.length}</div>
          <div data-sent className="mt-1.5 overflow-hidden rounded-[12px]" style={{ background: IOS.cell }}>
            {sent.map((f, i) => row(f, i, <button type="button" data-cancel={f.fid} onClick={() => { sfx.click(); cancelRequest(f.fid); }} className="shrink-0 rounded-full px-3 py-1.5 text-[14px]" style={{ background: IOS.fill2, color: IOS.label2 }}>{t('Cancel')}</button>, t('request sent · {when}', { when: ago(f.seen) })))}
          </div>
        </>
      )}
    </>
  );
}

export function Friends({ roomCode }: { roomCode?: string | null }) {
  const { friends, recent } = useFriends();
  const net = useFriendNet();
  const [tab, setTab] = useState<'friends' | 'recent'>(friends.length ? 'friends' : 'recent');
  const [code, setCode] = useState('');
  const [open, setOpen] = useState<Friend | null>(null);
  useEffect(() => { void pingAll(); const id = setInterval(() => void pingAll(), 30000); return () => clearInterval(id); }, [friends.length]);
  const list = tab === 'friends' ? friends : recent;
  const [adding, setAdding] = useState(false);
  const add = async () => {
    if (adding) return;
    setAdding(true);
    const r = await addFriendByCode(code);
    setAdding(false);
    friendToast(r);
    if (r === 'sent' || r === 'added' || r === 'pending') { setCode(''); setTab('friends'); }
  };
  const copyCode = async () => { try { await navigator.clipboard.writeText(myFid()); toast(t('Friend code copied'), 'success'); } catch { toast(myFid(), 'info', 6000); } };
  return (
    <IosPage>
      <NavBar back="/" backLabel="Nightfalls" title={t('Friends')} />
      <div className="pb-16">
        <div className="mt-2 rounded-[14px] p-4" style={{ background: IOS.cell }}>
          <div className="text-[13px] uppercase tracking-[0.04em]" style={{ color: IOS.label2 }}>{t('Your friend code')}</div>
          <button type="button" data-my-code onClick={copyCode} className="mt-1 font-mono text-[24px] font-bold tracking-[0.15em]">{myFid()}</button>
          <div className="mt-3 flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value.toLowerCase())} maxLength={16} placeholder={t('Add a friend by code')} className="h-10 min-w-0 flex-1 rounded-[10px] bg-black/40 px-3 font-mono text-[15px] outline-none" />
            <button type="button" data-add-code onClick={() => void add()} disabled={!code.trim() || adding} className="h-10 rounded-[10px] px-4 text-[15px] font-semibold disabled:opacity-40" style={{ background: IOS.blue }}>{adding ? t('Looking…') : t('Add')}</button>
          </div>
        </div>

        <Requests />

        <div className="mt-5 grid grid-cols-2 rounded-[9px] p-0.5" style={{ background: IOS.fill2 }}>
          {(['friends', 'recent'] as const).map((k) => (
            <button key={k} type="button" data-tab={k} onClick={() => setTab(k)} className="h-8 rounded-[7px] text-[13px] font-semibold" style={{ background: tab === k ? '#636366' : 'transparent' }}>{k === 'friends' ? `${t('Friends')} · ${friends.length}` : `${t('Played with')} · ${recent.length}`}</button>
          ))}
        </div>

        <div className="mt-3 overflow-hidden rounded-[12px]" style={{ background: IOS.cell }}>
          {list.length === 0 && <p className="p-5 text-center text-[14px]" style={{ color: IOS.label2 }}>{tab === 'friends' ? t('No friends yet. Add the people you play with, or share your code.') : t('Everyone you share a room with shows up here.')}</p>}
          {list.map((f, i) => {
            const pr = net.presence.get(f.fid);
            const friend = isFriend(f.fid);
            return (
              <div key={f.fid} data-friend={f.fid} className="flex items-center gap-3 px-4 py-2.5" style={{ borderTop: i ? `0.5px solid ${IOS.sep}` : undefined }}>
                <button type="button" onClick={() => setOpen(f)} className="relative shrink-0">
                  <Avatar index={f.avatar} photo={f.photo} frame={f.frame} size={44} ring={false} />
                  {friend && <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full" style={{ background: pr?.online ? '#30d158' : '#636366', boxShadow: '0 0 0 2px #1c1c1e' }} />}
                </button>
                <button type="button" onClick={() => setOpen(f)} className="min-w-0 flex-1 text-left">
                  <div className="truncate text-[17px]">{f.name}</div>
                  <div className="truncate text-[13px]" style={{ color: pr?.online ? '#30d158' : IOS.label2 }}>
                    {friend ? (pr?.online ? (pr.room ? t('In a {game} room · {code}', { game: GAME_NAME[pr.game ?? ''] ?? '', code: pr.room }) : pr.inGame ? t('Playing {game}', { game: GAME_NAME[pr.game ?? ''] ?? '' }) : t('Online')) : t('Offline')) : t('{n} games together · {when}', { n: f.games ?? 1, when: ago(f.seen) })}
                  </div>
                </button>
                {friend && pr?.room && !roomCode && <button type="button" onClick={() => { sfx.click(); navigate(`/join-${pr.room}`); }} className="rounded-full px-3 py-1.5 text-[14px] font-semibold" style={{ background: '#30d158', color: '#000' }}>{t('Join')}</button>}
                {friend && roomCode && pr?.online && <InviteBtn fid={f.fid} />}
                {!friend && (hasSent(f.fid)
                  ? <span className="rounded-full px-3 py-1.5 text-[13px]" style={{ background: IOS.fill2, color: IOS.label2 }}>{t('Requested')}</span>
                  : <button type="button" data-add={f.fid} onClick={() => friendToast(addFriend(f.fid, f))} className="rounded-full px-3 py-1.5 text-[14px] font-semibold" style={{ background: IOS.fill2, color: IOS.blue }}>＋ {t('Friend')}</button>)}
              </div>
            );
          })}
        </div>
        {tab === 'friends' && friends.length > 0 && <p className="mt-2 px-1 text-[12px]" style={{ color: IOS.label3 }}>{t('Friends show as online while Nightfalls is open on their phone.')}</p>}
      </div>
      <FriendCard f={open} onClose={() => setOpen(null)} roomCode={roomCode} />
    </IosPage>
  );
}

export function InviteBtn({ fid }: { fid: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  return (
    <button type="button" data-invite={fid} disabled={state === 'sending' || state === 'sent'} onClick={async () => { sfx.click(); setState('sending'); const ok = await sendInvite(fid); setState(ok ? 'sent' : 'failed'); if (!ok) toast(t('Could not reach your friend. Are they online?'), 'warn'); }}
      className="rounded-full px-3 py-1.5 text-[14px] font-semibold disabled:opacity-70" style={{ background: state === 'sent' ? IOS.fill2 : IOS.blue }}>
      {state === 'sent' ? `✓ ${t('Invited')}` : state === 'sending' ? '…' : t('Invite')}
    </button>
  );
}

/** A friend's card: their look, how often you played together, and what you can do. */
export function FriendCard({ f, onClose, roomCode }: { f: Friend | null; onClose: () => void; roomCode?: string | null }) {
  const net = useFriendNet();
  const pr = f ? net.presence.get(f.fid) : undefined;
  useEffect(() => { if (f && isFriend(f.fid)) void ping(f.fid); }, [f?.fid]);
  return (
    <AnimatePresence>
      {f && (
        <motion.div className="ios fixed inset-0 z-[80] flex items-end justify-center bg-black/60 sm:items-center" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div data-friend-card className="m-3 w-full max-w-sm overflow-hidden rounded-[22px] text-center" style={{ background: 'radial-gradient(80% 60% at 50% 0%, rgba(120,90,255,0.35), transparent 70%), #1c1c1e' }} initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-center pb-4 pt-12"><Avatar index={f.avatar} photo={f.photo} frame={f.frame} size={104} /></div>
            <div className="mt-6 text-[24px] font-bold">{f.name}</div>
            <div className="mt-1 text-[14px]" style={{ color: pr?.online ? '#30d158' : IOS.label2 }}>{isFriend(f.fid) ? (pr?.online ? (pr.room ? t('In a {game} room · {code}', { game: GAME_NAME[pr.game ?? ''] ?? '', code: pr.room }) : t('Online')) : t('Offline')) : t('Played with you')}</div>
            <div className="mx-6 mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-[12px] p-3" style={{ background: IOS.fill2 }}><div className="text-[22px] font-bold">{f.games ?? 0}</div><div className="text-[12px]" style={{ color: IOS.label2 }}>{t('games together')}</div></div>
              <div className="rounded-[12px] p-3" style={{ background: IOS.fill2 }}><div className="text-[15px] font-bold leading-[33px]">{ago(f.seen)}</div><div className="text-[12px]" style={{ color: IOS.label2 }}>{t('last played')}</div></div>
            </div>
            <div className="mt-2 font-mono text-[12px] tracking-[0.15em]" style={{ color: IOS.label3 }}>{f.fid}</div>
            <div className="flex flex-col gap-2 p-5">
              <button type="button" data-friend-view onClick={() => { onClose(); openProfile({ fid: f.fid, name: f.name, avatar: f.avatar, photo: f.photo, frame: f.frame }, true); }} className="h-11 rounded-[12px] text-[16px] font-semibold" style={{ background: IOS.fill2, color: IOS.blue }}>{t('View profile')}</button>
              {isFriend(f.fid) && pr?.room && !roomCode && <button type="button" onClick={() => { onClose(); navigate(`/join-${pr.room}`); }} className="h-12 rounded-[12px] text-[17px] font-semibold text-black" style={{ background: '#30d158' }}>{t('Join their room')}</button>}
              {isFriend(f.fid) && roomCode && <InviteBtn fid={f.fid} />}
              {!isFriend(f.fid) && <button type="button" disabled={hasSent(f.fid)} onClick={() => friendToast(addFriend(f.fid, f))} className="h-12 rounded-[12px] text-[17px] font-semibold disabled:opacity-50" style={{ background: IOS.blue }}>{hasSent(f.fid) ? t('Request sent') : `＋ ${t('Add as friend')}`}</button>}
              {isFriend(f.fid) && <button type="button" onClick={() => { removeFriend(f.fid); onClose(); }} className="h-11 rounded-[12px] text-[15px]" style={{ color: '#ff453a', background: IOS.fill2 }}>{t('Remove friend')}</button>}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The invite that pops up wherever you are. */
export function InvitePopup() {
  const { invite } = useFriendNet();
  useEffect(() => { if (invite) sfx.notify(); }, [invite?.at]);
  return (
    <AnimatePresence>
      {invite && (
        <motion.div data-invite-popup className="ios pointer-events-none fixed inset-x-0 top-0 z-[160] flex justify-center p-3" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ y: -120 }} animate={{ y: 0 }} exit={{ y: -120 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}>
          <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[18px] p-3" style={{ background: 'rgba(28,28,30,0.96)', boxShadow: '0 10px 40px rgba(0,0,0,0.6)', backdropFilter: 'blur(20px)' }}>
            <Avatar index={invite.from.avatar} photo={invite.from.photo} frame={invite.from.frame} size={44} ring={false} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-semibold">{t('{name} invites you', { name: invite.from.name })}</div>
              <div className="truncate text-[13px]" style={{ color: IOS.label2 }}>{GAME_NAME[invite.game ?? ''] ?? t('A game')} · {t('room')} {invite.code}</div>
            </div>
            <button type="button" onClick={dismissInvite} className="px-2 text-[15px]" style={{ color: IOS.label2 }}>{t('Later')}</button>
            <button type="button" data-join-invite onClick={() => { const c = invite.code; dismissInvite(); navigate(`/join-${c}`); }} className="rounded-full px-4 py-2 text-[15px] font-semibold text-black" style={{ background: '#30d158' }}>{t('Join')}</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Someone wants to be friends: accept or decline right there (it also waits in Friends). */
export function FriendRequestPopup() {
  const { request, accepted } = useFriendNet();
  useEffect(() => { if (request) sfx.notify(); }, [request?.at]);
  // my request was accepted
  useEffect(() => { if (accepted) { sfx.success(); toast(t('{name} accepted your friend request', { name: accepted.from.name }), 'success', 5000); dismissAccepted(); } }, [accepted?.at]);
  return (
    <AnimatePresence>
      {request && (
        <motion.div data-friend-request className="ios pointer-events-none fixed inset-x-0 bottom-0 z-[160] flex justify-center p-3" style={{ fontFamily: IOS.font, color: IOS.label, paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }} initial={{ y: 140 }} animate={{ y: 0 }} exit={{ y: 140 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}>
          <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[18px] p-3" style={{ background: 'rgba(28,28,30,0.96)', boxShadow: '0 10px 40px rgba(0,0,0,0.6)', backdropFilter: 'blur(20px)' }}>
            <Avatar index={request.from.avatar} photo={request.from.photo} frame={request.from.frame} size={44} ring={false} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-semibold">{t('{name} wants to be your friend', { name: request.from.name })}</div>
              <div className="truncate font-mono text-[12px]" style={{ color: IOS.label2 }}>{request.from.fid}</div>
            </div>
            <button type="button" data-decline-request onClick={() => { const f = request.from; declineRequest(f.fid); dismissRequest(); }} className="rounded-full px-3 py-2 text-[15px]" style={{ background: IOS.fill2, color: IOS.label2 }}>{t('Decline')}</button>
            <button type="button" data-accept-request onClick={() => { const f = request.from; acceptRequest(f.fid); dismissRequest(); sfx.success(); toast(t('Friend added'), 'success'); }} className="rounded-full px-4 py-2 text-[15px] font-semibold text-black" style={{ background: '#30d158' }}>{t('Accept')}</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** From the room lobby: invite friends who are online. */
export function InviteSheet({ open, onClose, roomCode }: { open: boolean; onClose: () => void; roomCode: string }) {
  const { friends } = useFriends();
  const net = useFriendNet();
  useEffect(() => { if (open) void pingAll(); }, [open]);
  const sorted = [...friends].sort((a, b) => Number(!!net.presence.get(b.fid)?.online) - Number(!!net.presence.get(a.fid)?.online));
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="ios fixed inset-0 z-[80] flex items-end justify-center bg-black/60 sm:items-center" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div data-invite-sheet className="m-3 max-h-[80vh] w-full max-w-md overflow-y-auto rounded-[20px] p-4" style={{ background: '#1c1c1e' }} initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="text-[17px] font-semibold">{t('Invite friends')} · <span className="font-mono">{roomCode}</span></div>
              <button type="button" onClick={onClose} className="text-[17px] font-semibold" style={{ color: IOS.blue }}>{t('Done')}</button>
            </div>
            {friends.length === 0 ? (
              <p className="mt-6 pb-4 text-center text-[14px]" style={{ color: IOS.label2 }}>{t('No friends yet. Add the people you play with, or share your code.')}</p>
            ) : (
              <div className="mt-3 overflow-hidden rounded-[12px]" style={{ background: 'rgba(44,44,46,1)' }}>
                {sorted.map((f, i) => {
                  const pr = net.presence.get(f.fid);
                  return (
                    <div key={f.fid} className="flex items-center gap-3 px-3 py-2.5" style={{ borderTop: i ? `0.5px solid ${IOS.sep}` : undefined }}>
                      <span className="relative"><Avatar index={f.avatar} photo={f.photo} frame={f.frame} size={38} ring={false} /><span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full" style={{ background: pr?.online ? '#30d158' : '#636366', boxShadow: '0 0 0 2px #2c2c2e' }} /></span>
                      <div className="min-w-0 flex-1"><div className="truncate text-[16px]">{f.name}</div><div className="text-[12px]" style={{ color: pr?.online ? '#30d158' : IOS.label2 }}>{pr ? (pr.online ? t('Online') : t('Offline')) : t('Checking…')}</div></div>
                      {pr?.online ? <InviteBtn fid={f.fid} /> : null}
                    </div>
                  );
                })}
              </div>
            )}
            <p className="mt-3 text-[12px]" style={{ color: IOS.label3 }}>{t('Friends show as online while Nightfalls is open on their phone. Others can still join with the code or the link.')}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
