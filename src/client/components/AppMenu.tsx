import { liteOn } from '../lib/motion';
import { StardustIcon } from './Stardust';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar } from './Avatar';
import { Group, IOS, Row, Segmented, SPRING, Toggle } from './ios';
import { SlideTutorial, TUTORIALS } from './SlideTutorial';
import type { TutGame } from './SlideTutorial';
import { navigate } from '../lib/router';
import { sfx, setVolume } from '../lib/audio';
import { t } from '../lib/i18n';
import { setPrefs, usePrefs } from '../lib/prefs';
import { claimable } from '../lib/progress';
import { wallet, myFrame } from '../lib/cosmetics';
import { GAME_VERSION, VERSION_LABEL } from '../../shared/protocol';
import { setLook } from '../lib/look';
import { voiceAvailable } from '../lib/voice';
import { AppGroup } from './AppInstall';

/* ============================================================ the menu
 * Everything that is not a game lives behind the ☰ button: your profile, the closet, WISH, the shop,
 * rewards and stats, then settings (language, sound, haptics, motion) and how to play each game.
 * It slides in from the right as an inset-grouped list, the way iOS settings look. */

export function MenuButton({ onClick, badge }: { onClick: () => void; badge?: number }) {
  return (
    <motion.button id="app-menu" type="button" whileTap={{ scale: 0.9 }} transition={SPRING} onClick={() => { sfx.click(); onClick(); }} aria-label={t('Menu')} className="relative flex h-9 w-9 items-center justify-center rounded-full" style={{ background: IOS.fill2 }}>
      {/* an eclipse: the moon with a dark disc slipping over it and a thin glowing rim */}
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
        <defs><radialGradient id="ecl" cx="40%" cy="38%" r="70%"><stop offset="0" stopColor="#fff8e6" /><stop offset="1" stopColor="#c9b7ff" /></radialGradient></defs>
        <circle cx="10" cy="10" r="7.2" fill="url(#ecl)" />
        <circle cx="12.6" cy="8.6" r="6.4" fill="#141418" />
        <circle cx="10" cy="10" r="8.6" fill="none" stroke="#c9b7ff" strokeOpacity="0.35" strokeWidth="0.8" />
      </svg>
      {!!badge && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full" style={{ background: '#ff453a', boxShadow: '0 0 0 2px #000' }} />}
    </motion.button>
  );
}

export function AppMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prefs = usePrefs();
  const gifts = claimable();
  const w = wallet();
  const [tut, setTut] = useState<TutGame | null>(null);
  const [howList, setHowList] = useState(false);
  const go = (to: string) => { onClose(); navigate(to); };
  const owned = w.owned.length;
  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div className="ios fixed inset-0 z-[70]" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/55" onClick={onClose} />
            <motion.aside data-menu className="absolute inset-y-0 right-0 flex w-[min(100vw,400px)] flex-col overflow-y-auto px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]" style={{ background: 'rgba(12,12,14,0.94)', backdropFilter: 'saturate(180%) blur(30px)', WebkitBackdropFilter: 'saturate(180%) blur(30px)', boxShadow: '-0.5px 0 0 rgba(255,255,255,0.1)' }} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 38 }}>
              <div className="flex h-[52px] items-center justify-between">
                <h2 className="text-[22px] font-bold tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{t('Menu')}</h2>
                <button type="button" onClick={() => { sfx.click(); onClose(); }} className="h-11 px-1 text-[17px] font-semibold" style={{ color: IOS.blue }}>{t('Done')}</button>
              </div>
              {/* the profile card */}
              <button type="button" onClick={() => go('/profile')} className="mt-2 flex items-center gap-3 rounded-[12px] p-3 text-left active:bg-white/10" style={{ background: IOS.cell }}>
                <Avatar index={prefs.avatar} photo={prefs.photo} frame={myFrame()} size={56} ring={false} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[20px] font-semibold tracking-[-0.02em]">{prefs.name}</span>
                  <span className="block text-[13px]" style={{ color: IOS.label2 }}>{prefs.cloudUid ? t('Signed in · progress is saved') : t('Guest · sign in to keep your progress')}</span>
                </span>
                <svg width="8" height="13" viewBox="0 0 8 13" aria-hidden><path d="m1.5 1.5 5 5-5 5" fill="none" stroke={IOS.label3} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>

              <Group header={t('Collection')}>
                <Row icon="👔" iconBg="#5e5ce6" title={t('Closet')} subtitle={t('{n} items · what you wear in every game', { n: owned })} onClick={() => go('/closet')} />
                <Row icon="✨" iconBg="#bf5af2" title="WISH" subtitle={t('Banners for every game')} onClick={() => go('/wish')} />
                <Row icon="🛍️" iconBg="#ff9f0a" title={t('Shop')} subtitle={<span className="inline-flex items-center gap-1 tabular-nums"><StardustIcon size={13} /> {w.coins.toLocaleString('id-ID')}</span>} onClick={() => go('/shop')} />
                <Row icon="🎁" iconBg="#ff375f" title={t('Rewards')} value={gifts > 0 ? <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 text-[13px] font-semibold text-white" style={{ background: '#ff453a' }}>{gifts}</span> : undefined} onClick={() => go('/rewards')} />
                <Row icon="👤" iconBg="#0a84ff" title={t('Profile')} subtitle={t('Stats, name, photo and sign-in')} onClick={() => go('/profile')} />
                <Row icon="👥" iconBg="#30d158" title={t('Friends')} subtitle={t('Your friend code, who is online, who you played with')} onClick={() => go('/friends')} />
              </Group>

              <Group header={t('Settings')}>
                <div className="flex items-center gap-3 px-4 py-2.5"><span className="flex-1 text-[17px]">{t('Look')}</span><div className="w-[150px]"><Segmented id="menu-look" value={prefs.look === 'modern' ? 'modern' : 'classic'} onChange={(v) => setLook(v)} options={[{ value: 'classic', label: t('Classic') }, { value: 'modern', label: t('Modern') }]} /></div></div>
                <div className="flex items-center gap-3 px-4 py-2.5"><span className="flex-1 text-[17px]">{t('Language')}</span><div className="w-[132px]"><Segmented id="menu-lang" value={prefs.lang} onChange={(v) => setPrefs({ lang: v })} options={[{ value: 'id', label: 'Indonesia' }, { value: 'en', label: 'English' }]} /></div></div>
                <Row title={t('Sound effects')} chevron={false}><Toggle label={t('Sound effects')} on={prefs.sfx} onChange={(v) => setPrefs({ sfx: v })} /></Row>
                <Row title={t('Music')} chevron={false}><Toggle label={t('Music')} on={prefs.music} onChange={(v) => setPrefs({ music: v })} /></Row>
                {voiceAvailable() && <Row title={t('Voices')} subtitle={t('The Mafia narrator and Luna speak')} chevron={false}><Toggle label={t('Voices')} on={prefs.voice !== false} onChange={(v) => setPrefs({ voice: v })} /></Row>}
                <div className="ios-row px-4 py-3" style={{ boxShadow: `inset 0 0.5px 0 ${IOS.sep}` }}>
                  <div className="mb-2 flex justify-between text-[17px]"><span>{t('Volume')}</span><span className="tabular-nums" style={{ color: IOS.label2 }}>{Math.round(prefs.volume * 100)}%</span></div>
                  <input aria-label={t('Volume')} type="range" min={0} max={1} step={0.05} value={prefs.volume} onChange={(e) => { const v = Number(e.target.value); setPrefs({ volume: v }); setVolume(v); }} className="ios-range w-full" />
                </div>
                <Row title={t('Haptics')} subtitle={t('Vibrate on taps (phones that support it)')} chevron={false}><Toggle label={t('Haptics')} on={prefs.haptics !== false} onChange={(v) => setPrefs({ haptics: v })} /></Row>
                <Row title={t('Reduce motion')} chevron={false}><Toggle label={t('Reduce motion')} on={!!prefs.calm} onChange={(v) => setPrefs({ calm: v })} /></Row>
                <Row title={t('Battery saver')} subtitle={t('Lite mode: borders and skins hold still, wishes show their result at once, no moving backgrounds or blur. Smoother on slower phones.')} chevron={false}><Toggle label={t('Battery saver')} on={liteOn()} onChange={(v) => setPrefs(v ? { saver: true } : { saver: undefined, autoLite: false })} /></Row>
                <Row title={t('Show FPS')} chevron={false}><Toggle label={t('Show FPS')} on={!!prefs.fps} onChange={(v) => setPrefs({ fps: v })} /></Row>
              </Group>

              <AppGroup />

              <Group header={t('Help')}>
                <Row icon="📖" iconBg="#0a84ff" title={t('How to play')} subtitle={t('A short lesson for each game')} onClick={() => setHowList(true)} />
                <Row icon="🌙" iconBg="#1c1c3a" title={t('Watch the intro again')} onClick={() => { try { sessionStorage.removeItem('nightfall.intro.session'); } catch { /* */ } onClose(); navigate('/'); setTimeout(() => location.reload(), 50); }} />
              </Group>
              <p className="mt-6 text-center text-[12px]" style={{ color: IOS.label3 }}>Nightfalls v{VERSION_LABEL}</p>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* which game to learn */}
      <AnimatePresence>
        {howList && (
          <motion.div className="ios fixed inset-0 z-[75] flex items-end justify-center sm:items-center" style={{ fontFamily: IOS.font, color: IOS.label }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setHowList(false)}>
            <div className="absolute inset-0 bg-black/50" />
            <motion.div className="relative w-full max-w-[480px] rounded-t-[14px] px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-2 sm:rounded-[14px]" style={{ background: 'rgba(28,28,30,0.97)' }} initial={{ y: 60 }} animate={{ y: 0 }} transition={SPRING} onClick={(e) => e.stopPropagation()}>
              <div className="mx-auto mb-3 h-[5px] w-9 rounded-full sm:hidden" style={{ background: IOS.label3 }} />
              <div className="mb-1 text-center text-[17px] font-semibold">{t('How to play')}</div>
              <Group>
                <Row icon="👁️" iconBg="#ff9f0a" title="Undercover" onClick={() => { setHowList(false); go('/undercover-intro'); }} />
                {(Object.keys(TUTORIALS) as TutGame[]).map((g) => <Row key={g} icon="•" iconBg={TUTORIALS[g].tint} title={TUTORIALS[g].name} onClick={() => { setHowList(false); setTut(g); }} />)}
              </Group>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>{tut && <SlideTutorial game={tut} onClose={() => setTut(null)} />}</AnimatePresence>
    </>
  );
}
