import { useRoute } from '../lib/router';
import { MiniClue } from '../profiler/ClueSkins';
import { MiniBoard } from '../wordgrid/BoardSets';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar } from './Avatar';
import { MiniCard, MiniPolaroid } from './Skins';
import { MiniDoc } from './DocSkins';
import { MiniMoth } from './Luna';
import { Still } from './Still';
import { ThemedCard, ThemeAura, themeOf } from './ProfileThemes';
import { IOS } from './ios';
import { FRAMES, itemById, RARITY, RARITY_ORDER, slotOf, myFrame, wallet } from '../lib/cosmetics';
import { addFriend, cachedCard, fetchCard, isFriend, myFid, sendSocial, startFriendNet, useFriendNet, useFriends, hasSent, friendToast } from '../lib/friends';
import { FLEX_MAX, myCard, myFlex, setFlex, useSocial, type FlexItem, type PublicCard } from '../lib/social';
import { getPrefs, usePrefs } from '../lib/prefs';
import { sfx } from '../lib/audio';
import { toast } from '../lib/toast';
import { t } from '../lib/i18n';

/* ============================================================ a player's profile
 * Tap someone in a room: a small card pops up (their look, add friend, view profile). Their profile shows
 * their numbers, likes and followers, and the skins they show off, each with its constellation. Opened from
 * anywhere with openProfile(); the host is mounted once in App. */

export interface Look { fid?: string; name: string; avatar: number; photo?: string; frame?: string }
type Open = { look: Look; full: boolean } | null;
let open: Open = null;
const subs = new Set<() => void>();
const set = (v: Open) => { open = v; subs.forEach((f) => f()); };
/** Show a player's small card (full=false) or their whole profile. */
export const openProfile = (look: Look, full = false) => set({ look, full });
const useOpen = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => open);

/** "Following" as in people you follow (the plain key is the Tracker's "Membuntuti") */
const FOLLOWING = () => (getPrefs().lang === 'id' ? 'Mengikuti' : 'Following');
const RCOL: Record<string, string> = { sovereign: '#ffe08a', special: '#ff5f8a', eternal: '#ffd98a', celestial: '#b8c8ff', mythical: '#ff8a9a', legendary: '#ffc94a', epic: '#c77dff', rare: '#5ab0ff', common: '#c9c3b8' };

/** One skin someone shows off, with its name and constellation. */
export function FlexThumb({ item, avatar, photo, size = 64 }: { item: FlexItem; avatar: number; photo?: string; size?: number }) {
  const def = itemById(item.id);
  if (!def) return null;
  const slot = slotOf(def);
  const tag = `${def.id}${item.level > 1 ? `@${item.level}` : ''}${item.cons ? `#${item.cons}` : ''}`;
  const col = RCOL[def.rarity] ?? '#fff';
  return (
    <div data-flex={def.id} className="flex flex-col items-center gap-1 text-center">
      <div className="relative flex items-center justify-center" style={{ width: size * 1.8, height: size * 1.8 }}>
        <Still>
          {slot === 'frame' ? <Avatar index={avatar} photo={photo} frame={tag} size={size} ring={false} />
            : slot === 'card' ? <MiniCard def={def} size={size} cons={item.cons} />
            : slot === 'polaroid' ? <MiniPolaroid def={def} size={size} cons={item.cons} />
            : def.moth ? <MiniMoth def={def} size={size} cons={item.cons} />
            : def.doc ? <MiniDoc def={def} size={size} cons={item.cons} />
    : def.clue ? <MiniClue def={def} size={size} /> : def.board ? <MiniBoard def={def} size={size} /> : null}
        </Still>
      </div>
      <div className="line-clamp-2 w-full max-w-[8.5rem] break-words text-[12px] font-semibold leading-tight">{t(def.name)}</div>
      <div className="flex max-w-full flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-[10px] font-bold uppercase tracking-wide" style={{ color: col }}>
        <span>{t(RARITY[def.rarity].name)}</span>
        {item.cons > 0 && <span className="rounded-full px-1.5 text-[10px]" style={{ background: `${col}26` }}>C{item.cons}</span>}
        {item.level > 1 && <span className="text-white/70">{'★'.repeat(item.level)}</span>}
      </div>
    </div>
  );
}

export function ProfileHost() {
  const o = useOpen();
  // leaving the page closes the profile
  const route = useRoute();
  useEffect(() => { set(null); }, [route.name]);
  return (
    <AnimatePresence>
      {o && !o.full && <MiniProfile key="mini" look={o.look} />}
      {o && o.full && <FullProfile key="full" look={o.look} />}
    </AnimatePresence>
  );
}

function FriendBtn({ look, compact }: { look: Look; compact?: boolean }) {
  useFriends();
  if (!look.fid || look.fid === myFid()) return null;
  const friend = isFriend(look.fid);
  const sent = hasSent(look.fid);
  return (
    <button type="button" data-profile-add disabled={friend || sent} onClick={() => friendToast(addFriend(look.fid!, { name: look.name, avatar: look.avatar, photo: look.photo, frame: look.frame }))}
      className={`flex items-center justify-center gap-1.5 rounded-[12px] font-semibold disabled:opacity-60 ${compact ? 'h-10 px-3 text-[14px]' : 'h-11 flex-1 text-[15px]'}`} style={{ background: friend ? IOS.fill2 : '#30d158', color: friend ? IOS.label2 : '#000' }}>
      {friend ? `★ ${t('Friend')}` : sent ? t('Requested') : `＋ ${t('Add friend')}`}
    </button>
  );
}

function MiniProfile({ look }: { look: Look }) {
  const mine = !!look.fid && look.fid === myFid();
  return (
    <motion.div className="ios fixed inset-0 z-[85] flex items-end justify-center bg-black/50 sm:items-center" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => set(null)}>
      <motion.div data-mini-profile className="m-3 w-full max-w-xs" initial={{ y: 40, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, scale: 0.95 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} onClick={(e) => e.stopPropagation()}>
        <ThemedCard frame={look.frame} className="rounded-[20px] p-4 text-center" plain={{ background: 'radial-gradient(80% 60% at 50% 0%, rgba(120,90,255,0.3), transparent 70%), #1c1c1e' }}>
        <div className="flex justify-center" style={{ paddingTop: 40, paddingBottom: 42 }}><Avatar index={look.avatar} photo={look.photo} frame={look.frame} size={76} /></div>
        <div className="truncate text-[20px] font-bold">{look.name}</div>
        <div className="mt-3 flex gap-2">
          <button type="button" data-view-profile onClick={() => { sfx.click(); set({ look, full: true }); }} className="h-11 flex-1 rounded-[12px] text-[15px] font-semibold" style={{ background: IOS.blue }}>{t('View profile')}</button>
          {!mine && <FriendBtn look={look} compact />}
        </div>
        {!look.fid && <p className="mt-2 text-[12px]" style={{ color: IOS.label3 }}>{t('This player is on an older version, so their profile cannot be opened.')}</p>}
        </ThemedCard>
      </motion.div>
    </motion.div>
  );
}

function FullProfile({ look }: { look: Look }) {
  usePrefs();
  useFriendNet();
  const so = useSocial();
  // only my own code is me: a player without a code (an older version) is someone else, shown as they look
  const mine = !!look.fid && look.fid === myFid();
  const [state, setState] = useState<'loading' | 'ok' | 'offline'>(mine ? 'ok' : look.fid ? 'loading' : 'offline');
  const card: PublicCard | null = mine ? myCard(myFrame()) : look.fid ? cachedCard(look.fid) : null;
  useEffect(() => {
    if (mine || !look.fid) return;
    startFriendNet();
    let live = true;
    fetchCard(look.fid).then((c) => { if (live) setState(c ? 'ok' : 'offline'); });
    return () => { live = false; };
  }, [look.fid]);
  const liked = !!look.fid && so.liked.includes(look.fid);
  const following = !!look.fid && so.following.includes(look.fid);
  const act = async (kind: 'like' | 'unlike' | 'follow' | 'unfollow') => {
    if (!look.fid) return;
    sfx.click();
    const c = await sendSocial(look.fid, kind);
    if (!c) toast(t('Could not reach them right now. Try again while they are online.'), 'warn');
  };
  const show = card ?? { name: look.name, avatar: look.avatar, photo: look.photo, frame: look.frame, games: 0, wins: 0, mafia: 0, uc: 0, deepBest: 0, likes: 0, followers: 0, following: 0, flex: [] as FlexItem[] };
  const frameDef = show.frame ? itemById(show.frame.split(/[@#~]/)[0]) : undefined;
  const frameCons = Number(show.frame?.match(/#(\d)/)?.[1] ?? 0);
  return (
    <motion.div className="ios fixed inset-0 z-[86] flex items-end justify-center bg-black/60 sm:items-center" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => set(null)}>
      <motion.div data-full-profile className="relative isolate max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[24px] sm:m-3 sm:max-w-2xl sm:rounded-[24px] lg:max-w-4xl" style={{ background: 'radial-gradient(90% 40% at 50% 0%, rgba(120,90,255,0.35), transparent 75%), #141416' }} initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }} onClick={(e) => e.stopPropagation()}>
        <ThemeAura frame={show.frame} />
        <div className="relative z-10 flex justify-end p-3"><button type="button" onClick={() => set(null)} className="h-8 w-8 rounded-full text-[15px]" style={{ background: IOS.fill2 }}>✕</button></div>
        <div className="relative z-10 lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-2">
        <div>
        {/* their card: a themed frame dresses it */}
        <ThemedCard data="their-card" frame={themeOf(show.frame) ? show.frame : undefined} className={themeOf(show.frame) ? 'mx-4 rounded-[22px] pb-4' : ''}>
        {/* the frame's art spills out about half the photo's size each way: leave it the room */}
        <div className="flex justify-center" style={{ paddingTop: 56, paddingBottom: 60 }}><Avatar index={show.avatar} photo={show.photo} frame={show.frame} size={112} /></div>
        <div className="px-5 text-center">
          <div className="text-[26px] font-bold leading-tight">{show.name}</div>
          {frameDef && <div className="mt-1 text-[13px] font-semibold" style={{ color: RCOL[frameDef.rarity] }}>{t(frameDef.name)}{frameCons ? ` · C${frameCons}` : ''}</div>}
          {state === 'loading' && <div className="mt-1 text-[12px]" style={{ color: IOS.label3 }}>{t('Loading their profile…')}</div>}
          {state === 'offline' && !card && <div className="mt-1 text-[12px]" style={{ color: IOS.label3 }}>{t('They are offline: showing what we know.')}</div>}
        </div>
        </ThemedCard>
        {/* likes, followers, following */}
        <div className="mx-5 mt-4 grid grid-cols-3 gap-2 text-center">
          {[[show.likes, t('Likes')], [show.followers, t('Followers')], [show.following, FOLLOWING()]].map(([n, l]) => (
            <div key={String(l)} className="rounded-[14px] py-2.5" style={{ background: IOS.fill2 }}><div className="text-[20px] font-bold tabular-nums" data-count={l}>{Number(n).toLocaleString('id-ID')}</div><div className="text-[12px]" style={{ color: IOS.label2 }}>{l}</div></div>
          ))}
        </div>
        {/* actions */}
        {!mine && look.fid && (
          <div className="mx-5 mt-3 flex gap-2">
            <motion.button type="button" data-like whileTap={{ scale: 0.92 }} onClick={() => act(liked ? 'unlike' : 'like')} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[12px] text-[15px] font-semibold" style={{ background: liked ? 'rgba(255,55,95,0.2)' : IOS.fill2, color: liked ? '#ff375f' : IOS.label }}>
              <motion.span key={String(liked)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }}>{liked ? '♥' : '♡'}</motion.span> {liked ? t('Liked') : t('Like')}
            </motion.button>
            <button type="button" data-follow onClick={() => act(following ? 'unfollow' : 'follow')} className="h-11 flex-1 rounded-[12px] text-[15px] font-semibold" style={{ background: following ? IOS.fill2 : IOS.blue, color: following ? IOS.label2 : '#fff' }}>{following ? `✓ ${FOLLOWING()}` : t('Follow')}</button>
            <FriendBtn look={look} />
          </div>
        )}
        </div>
        <div className="lg:pt-4">
        {/* numbers */}
        <div className="mx-5 mt-4 grid grid-cols-3 gap-2 text-center">
          {[[show.games, t('Games')], [show.wins, t('Wins')], [`${show.deepBest.toLocaleString('id-ID')} m`, 'Deep Cover'], [show.mafia, 'Mafia'], [show.uc, 'Undercover']].map(([n, l]) => (
            <div key={String(l)} className="rounded-[12px] py-2" style={{ background: 'rgba(255,255,255,0.04)' }}><div className="text-[16px] font-bold tabular-nums">{typeof n === 'number' ? n.toLocaleString('id-ID') : n}</div><div className="text-[11px]" style={{ color: IOS.label2 }}>{l}</div></div>
          ))}
        </div>
        {/* the flex */}
        <div className="mx-5 mb-6 mt-5">
          <div className="text-[13px] font-semibold uppercase tracking-[0.04em]" style={{ color: IOS.label2 }}>✨ {t('Flex')}</div>
          {show.flex.length === 0 ? <p className="mt-2 text-[13px]" style={{ color: IOS.label3 }}>{mine ? t('Pick the skins you want to show off on your profile.') : t('Nothing to show off yet.')}</p> : (
            <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-4 rounded-[16px] p-3 sm:grid-cols-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
              {show.flex.map((f) => <FlexThumb key={f.id} item={f} avatar={show.avatar} photo={show.photo} size={52} />)}
            </div>
          )}
        </div>
        </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** On my own profile: my likes and followers, the skins I show off, and the picker to choose them. */
export function MyFlex({ classic }: { classic?: boolean }) {
  const prefs = usePrefs();
  const so = useSocial();
  const [picking, setPicking] = useState(false);
  const flex = myFlex();
  const box = classic ? 'border border-white/15 bg-black/40 p-4' : 'rounded-[14px] p-4';
  return (
    <section data-my-flex className={`mt-4 ${box}`} style={classic ? undefined : { background: IOS.cell }}>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[[so.likers.length, t('Likes')], [so.followers.length, t('Followers')], [so.following.length, FOLLOWING()]].map(([n, l]) => (
          <div key={String(l)}><div className="text-[20px] font-bold tabular-nums">{Number(n).toLocaleString('id-ID')}</div><div className="text-[12px] opacity-60">{l}</div></div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="text-[13px] font-semibold uppercase tracking-[0.04em] opacity-70">✨ {t('Flex')}</div>
        <div className="flex gap-3 text-[14px] font-semibold" style={{ color: classic ? '#ffd98a' : IOS.blue }}>
          <button type="button" data-edit-flex onClick={() => { sfx.click(); setPicking(true); }}>{t('Choose')}</button>
          <button type="button" onClick={() => { sfx.click(); openProfile({ fid: prefs.friendId, name: prefs.name, avatar: prefs.avatar, photo: prefs.photo, frame: myFrame() }, true); }}>{t('Preview')}</button>
        </div>
      </div>
      {flex.length === 0 ? <p className="mt-2 text-[13px] opacity-60">{t('Pick the skins you want to show off on your profile.')}</p> : (
        <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">{flex.map((f) => <FlexThumb key={f.id} item={f} avatar={prefs.avatar} photo={prefs.photo} size={48} />)}</div>
      )}
      <AnimatePresence>{picking && <FlexPicker onClose={() => setPicking(false)} />}</AnimatePresence>
    </section>
  );
}

/** Pick up to six skins to show off. */
export function FlexPicker({ onClose }: { onClose: () => void }) {
  const prefs = usePrefs();
  const so = useSocial();
  const flex = myFlex();
  const owned = wallet().owned;
  const choices = FRAMES.filter((f) => !f.tone && owned.includes(f.id) && f.rarity !== 'common').sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity) || (prefs.cons?.[b.id] ?? 0) - (prefs.cons?.[a.id] ?? 0));
  const picked = so.flex?.length ? so.flex : flex.map((f) => f.id);
  const toggle = (id: string) => {
    sfx.click();
    if (picked.includes(id)) setFlex(picked.filter((x) => x !== id));
    else if (picked.length < FLEX_MAX) setFlex([...picked, id]);
    else toast(t('Up to {n} skins.', { n: FLEX_MAX }), 'warn');
  };
  return (
    <motion.div className="ios fixed inset-0 z-[86] flex items-end justify-center bg-black/60 sm:items-center" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div data-flex-picker className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-[22px] p-4 sm:m-3 sm:max-w-2xl sm:rounded-[22px] lg:max-w-4xl" style={{ background: '#1c1c1e' }} initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="text-[17px] font-semibold">{t('Choose your flex')} · {picked.length}/{FLEX_MAX}</div>
          <button type="button" onClick={onClose} className="text-[17px] font-semibold" style={{ color: IOS.blue }}>{t('Done')}</button>
        </div>
        {choices.length === 0 ? <p className="mt-6 pb-6 text-center text-[14px]" style={{ color: IOS.label2 }}>{t('Get skins from WISH to show them off here.')}</p> : (
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
            {choices.map((d) => {
              const on = picked.includes(d.id);
              return (
                <button key={d.id} type="button" data-pick={d.id} onClick={() => toggle(d.id)} className="relative rounded-[14px] p-2" style={{ background: on ? 'rgba(10,132,255,0.18)' : 'rgba(255,255,255,0.04)', boxShadow: on ? `inset 0 0 0 2px ${IOS.blue}` : undefined }}>
                  {on && <span className="absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full text-[12px] font-bold" style={{ background: IOS.blue }}>{picked.indexOf(d.id) + 1}</span>}
                  <FlexThumb item={{ id: d.id, cons: prefs.cons?.[d.id] ?? 0, level: slotOf(d) === 'frame' ? prefs.levels?.[d.id] ?? 1 : 1 }} avatar={prefs.avatar} photo={prefs.photo} size={44} />
                </button>
              );
            })}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
