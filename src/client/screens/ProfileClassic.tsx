import { liteOn } from '../lib/motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MyFlex } from '../components/PlayerProfile';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar, AVATARS } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { setVolume, sfx, syncMusic } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { calmChosen } from '../lib/motion';
import { preloadCloud, useCloud } from '../lib/cloud';
import { frameById, RARITY, syncProfile, wallet, wornTag } from '../lib/cosmetics';
import { fileToSource, isPixelPhoto, renderPhoto } from '../lib/photo';
import { achState, ACHIEVEMENTS, stats } from '../lib/progress';
import { residentNumber } from '../components/ResidentCard';
import { LoginBox } from './AccountScreen';
import { shareCard } from './ProfileScreen';
import { setLook, useLook } from '../lib/look';
import { voiceAvailable } from '../lib/voice';

/* ============================================================ the classic profile
 * The original noir page: the player pass like an ID card, then name and photo, sign-in, settings and
 * your record. One page holds everything. */

const GOLD = '#d9a21b';
const card = 'rounded-[16px] border border-white/10 bg-black/35 p-4';

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className={card}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-['Anton'] text-[19px] uppercase tracking-wide text-[#f3ece0]">{t(title)}</h2>
        {right}
      </div>
      {children}
    </motion.section>
  );
}

function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" onClick={() => { sfx.select(); onChange(!on); }} className="flex w-full items-center gap-3 py-2 text-left">
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-bold text-[#f3ece0]">{t(label)}</span>
        {hint && <span className="block text-[12px] text-[#8c8173]">{t(hint)}</span>}
      </span>
      <span className="relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300" style={{ background: on ? GOLD : 'rgba(255,255,255,0.15)' }}>
        <motion.span className="absolute top-1 h-5 w-5 rounded-full bg-white shadow" animate={{ left: on ? 26 : 4 }} transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
      </span>
    </button>
  );
}

function Choice<T extends string>({ value, options, onChange, id }: { value: T; options: [T, string][]; onChange: (v: T) => void; id?: string }) {
  return (
    <div id={id} className="inline-flex overflow-hidden rounded-full border border-white/15 text-[12px] font-bold">
      {options.map(([v, label]) => (
        <button key={v} type="button" data-value={v} onClick={() => { sfx.select(); onChange(v); }} className={`px-3 py-1.5 transition-colors ${value === v ? 'bg-[#d9a21b] text-[#2a1805]' : 'text-[#c9bfae]'}`}>{label}</button>
      ))}
    </div>
  );
}

/** The player pass: the same identity in every game, shown like an ID card. */
function PlayerPass({ onPhoto }: { onPhoto: () => void }) {
  const prefs = usePrefs();
  const w = wallet();
  const id = prefs.cloudUid ?? prefs.guestId ?? prefs.localId;
  const worn = prefs.frame ? frameById(prefs.frame) : undefined;
  const tint = worn ? (worn.rarity === 'mythical' ? '#b77cff' : RARITY[worn.rarity].color) : GOLD;
  const since = useMemo(() => new Date(prefs.issuedAt ?? Date.now()).toLocaleDateString(prefs.lang === 'id' ? 'id-ID' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' }), [prefs.issuedAt, prefs.lang]);
  return (
    <motion.div initial={{ opacity: 0, rotateX: 12, y: 16 }} animate={{ opacity: 1, rotateX: 0, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} style={{ perspective: 1000 }} className="mx-auto w-full max-w-[30rem]">
      <div className="relative overflow-hidden rounded-[18px] border p-4 sm:p-5" style={{ borderColor: `${tint}99`, background: `radial-gradient(90% 120% at 0% 0%, ${tint}33, transparent 60%), linear-gradient(135deg, #1f1712, #0d0a09)`, boxShadow: `0 30px 60px -30px #000, 0 0 40px -20px ${tint}` }}>
        <div className="pointer-events-none absolute inset-0 opacity-[0.06]" style={{ background: 'repeating-linear-gradient(135deg, #fff 0 1px, transparent 1px 8px)' }} />
        <motion.div className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.10), transparent)' }} initial={{ x: '-120%' }} animate={{ x: '420%' }} transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 3.5, ease: 'easeInOut' }} />
        <div className="relative flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.25em]" style={{ color: tint }}>
          <span>Nightfalls</span><span>{t('Player pass')}</span>
        </div>
        <div className="relative mt-3 flex items-center gap-4">
          <button type="button" onClick={onPhoto} className="relative mx-9 my-10 shrink-0" aria-label={t('Change photo')}>
            <Avatar index={prefs.avatar} photo={prefs.photo} frame={wornTag() ?? undefined} size={92} ring={false} />
            <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-black/40 bg-[#efe9df] text-[#1c1816]"><Icon name="photo" size={14} /></span>
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-[9px] uppercase tracking-[0.25em] text-[#8c8173]">{t('Name')}</div>
            <div className="truncate font-['Anton'] text-[clamp(1.6rem,7vw,2.3rem)] uppercase leading-none text-[#f3ece0]">{prefs.name}</div>
            <div className="mt-1.5 font-mono text-[11px] tracking-wider text-[#c9bfae]">{t('Friend code')}: {prefs.friendId ?? '—'}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
              {prefs.cloudUid ? <span className="rounded-full bg-[#7ddc8c]/15 px-2 py-0.5 text-[#7ddc8c]">● {t('Synced')}</span> : <span className="rounded-full bg-white/10 px-2 py-0.5 text-[#c9bfae]">{t('Guest')}</span>}
              {worn && <span className="rounded-full px-2 py-0.5" style={{ background: `${tint}26`, color: tint }}>{t(worn.name)}</span>}
            </div>
          </div>
        </div>
        <div className="relative mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
          <div><div className="text-[9px] uppercase tracking-[0.2em] text-[#8c8173]">{t('Stardust')}</div><div className="font-['Anton'] text-[18px] text-[#ffe08a]">{w.coins.toLocaleString('id-ID')}</div></div>
          <div><div className="text-[9px] uppercase tracking-[0.2em] text-[#8c8173]">{t('Frames')}</div><div className="font-['Anton'] text-[18px] text-[#f3ece0]">{w.owned.length}</div></div>
          <div><div className="text-[9px] uppercase tracking-[0.2em] text-[#8c8173]">{t('Since')}</div><div className="font-['Anton'] text-[15px] leading-[1.6] text-[#f3ece0]">{since}</div></div>
        </div>
      </div>
    </motion.div>
  );
}

const linkBtn = 'flex w-full items-center justify-between rounded-[10px] bg-white/5 px-4 py-3 text-left text-[14px] text-[#f3ece0]';

export function ProfileClassic({ wide }: { wide?: boolean } = {}) {
  const prefs = usePrefs();
  const cloud = useCloud();
  const look = useLook();
  useEffect(() => { preloadCloud(); if (!getPrefs().issuedAt) setPrefs({ issuedAt: Date.now() }); }, []);
  const [name, setName] = useState(prefs.name);
  const [pickPortrait, setPickPortrait] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const st = stats();
  const dc = prefs.deepcover;
  const achDone = ACHIEVEMENTS.filter((a) => achState(a).claimed).length;
  const signedIn = !!cloud.user || !!prefs.cloudUid;

  const saveName = () => {
    const n = name.trim().slice(0, 18) || prefs.name;
    setName(n);
    if (n !== prefs.name) { setPrefs({ name: n }); syncProfile(); sfx.select(); toast(t('Name saved.'), 'success'); }
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    try {
      const src = await fileToSource(f);
      setPrefs({ photoSrc: src, photo: await renderPhoto(src, prefs.photoPixel) });
      syncProfile();
      sfx.reveal();
    } catch (e) { toast(t((e as Error).message), 'error'); }
  };
  const setPixel = async (pixel: boolean) => {
    setPrefs({ photoPixel: pixel });
    if (prefs.photoSrc) { setPrefs({ photo: await renderPhoto(prefs.photoSrc, pixel) }); syncProfile(); }
  };

  return (
    <div data-profile="classic" className="relative min-h-screen overflow-hidden pb-16" style={{ background: 'radial-gradient(70% 50% at 50% 0%, rgba(255,190,90,0.14), transparent 70%), radial-gradient(120% 90% at 50% 40%, #1d1512, #0a0706 80%)' }}>
      <div className={`mx-auto px-4 pt-4 ${wide ? 'max-w-xl lg:max-w-5xl' : 'max-w-xl'}`}>
        <div className="flex items-center justify-between">
          <button type="button" data-edge="left" onClick={() => { sfx.click(); history.length > 1 ? history.back() : navigate('/'); }} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#efe9df] text-[#1c1816] shadow-[0_4px_0_rgba(0,0,0,0.5)]" aria-label={t('Back')}><Icon name="back" size={18} /></button>
          <h1 className="font-['Anton'] text-[26px] uppercase tracking-wide text-[#f3ece0]">{t('Profile')}</h1>
          <span className="w-11" />
        </div>

        <div className="mt-5"><PlayerPass onPhoto={() => fileRef.current?.click()} /></div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="mt-3 flex justify-center">
          <button id="share-card" type="button" onClick={() => { sfx.click(); shareCard(); }} className="rounded-full border border-[#d9a21b]/50 bg-[#d9a21b]/10 px-4 py-2 text-[12px] font-bold uppercase tracking-[0.15em] text-[#ffe08a]">↗ {t('Share profile card')}</button>
        </div>

        <div className={wide ? 'mt-5 space-y-4 lg:block lg:columns-2 lg:gap-4 lg:space-y-0 [&>*]:lg:mb-4 [&>*]:lg:break-inside-avoid' : 'mt-5 space-y-4'}>
          <Section title="Edit profile">
            <label className="text-[11px] uppercase tracking-[0.2em] text-[#8c8173]">{t('Display name')}</label>
            <div className="mt-1 flex gap-2">
              <input id="profile-name" className="min-w-0 flex-1 rounded-[10px] border border-white/15 bg-black/40 px-4 py-2.5 text-[15px] text-[#f3ece0] outline-none focus:border-[#d9a21b]" value={name} maxLength={18} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget.blur())} />
              <button type="button" onClick={saveName} className="rounded-[10px] bg-[#d9a21b] px-4 font-['Anton'] uppercase text-[#2a1805]">{t('Save')}</button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} className="rounded-[10px] border border-white/15 py-2.5 text-[13px] font-bold text-[#f3ece0]"><Icon name="photo" size={14} className="mr-1 inline" />{prefs.photo ? t('Change photo') : t('Upload photo')}</button>
              {prefs.photo
                ? <button type="button" onClick={() => { setPrefs({ photo: undefined, photoSrc: undefined }); syncProfile(); sfx.click(); }} className="rounded-[10px] border border-white/15 py-2.5 text-[13px] text-[#c9bfae]">{t('Remove photo')}</button>
                : <button type="button" onClick={() => { sfx.click(); setPickPortrait((v) => !v); }} className="rounded-[10px] border border-white/15 py-2.5 text-[13px] text-[#c9bfae]">{t('Choose a portrait')}</button>}
            </div>
            {prefs.photo && <Switch on={isPixelPhoto(prefs.photo) || prefs.photoPixel} onChange={setPixel} label="Pixelate my photo" hint="Turns your photo into a pixel portrait" />}
            <AnimatePresence initial={false}>
              {pickPortrait && !prefs.photo && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-8">
                    {AVATARS.map((i) => (
                      <button key={i} type="button" aria-label={`Portrait ${i + 1}`} onClick={() => { sfx.select(); setPrefs({ avatar: i }); syncProfile(); }} className={`rounded-[8px] p-1 ${prefs.avatar === i ? 'bg-[#d9a21b]/30 outline outline-2 outline-[#d9a21b]' : 'bg-white/5'}`}><Avatar index={i} size={38} ring={false} /></button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <button type="button" onClick={() => { sfx.click(); navigate('/closet'); }} className="mt-3 flex w-full items-center justify-between rounded-[10px] border border-[#d9a21b]/40 bg-[#d9a21b]/10 px-4 py-3 text-left">
              <span><span className="block text-[14px] font-bold text-[#ffe08a]">{t('Frames & closet')}</span><span className="block text-[12px] text-[#c9bfae]">{t('Change the frame around your photo')}</span></span>
              <span className="text-[#ffe08a]">→</span>
            </button>
          </Section>

          <Section title="Account" right={signedIn ? <span className="text-[11px] text-[#7ddc8c]">● {t('Saved to your account')}</span> : undefined}>
            <div data-account><LoginBox classic /></div>
          </Section>

          <Section title="Your record">
            <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
              {([
                ['Games', st.games], ['Wins', st.wins], ['Mafia', st.mafiaGames], ['Undercover', st.ucGames],
                ['Deep Cover best', `${Math.round(dc?.best ?? 0).toLocaleString('id-ID')} m`], ['Deep Cover days', Object.keys(dc?.daily ?? {}).length],
                ['Case stars', Object.values(prefs.cases?.story ?? {}).reduce((a, n) => a + n, 0)], ['Casino best', (prefs.casino?.best ?? 0).toLocaleString('id-ID')]
              ] as [string, number | string][]).map(([k, v]) => (
                <div key={k} className="rounded-[10px] bg-white/5 py-2"><div className="px-1 text-[10px] uppercase tracking-[0.2em] text-[#8c8173]">{k === 'Mafia' || k === 'Undercover' ? k : t(k)}</div><div className="font-['Anton'] text-[22px] text-[#f3ece0]">{v}</div></div>
              ))}
            </div>
            <MyFlex classic />
            <div className="mt-3 space-y-2">
              <button type="button" onClick={() => { sfx.click(); navigate('/rewards'); }} className={linkBtn}><span>{t('Achievements')} <span className="text-[#c9bfae]">{achDone}/{ACHIEVEMENTS.length}</span></span><span>→</span></button>
              <button type="button" onClick={() => { sfx.click(); navigate('/stats'); }} className={linkBtn}><span>{t('Mafia match history')}</span><span>→</span></button>
              <button type="button" onClick={() => { sfx.click(); navigate('/deepcover-board'); }} className={linkBtn}><span>{t('Deep Cover leaderboard')}</span><span>→</span></button>
            </div>
          </Section>

          <Section title="Settings">
            <div className="flex items-center justify-between py-2">
              <span className="text-[14px] font-bold text-[#f3ece0]">{t('Look')}</span>
              <Choice id="profile-look" value={look} onChange={setLook} options={[['classic', t('Classic')], ['modern', t('Modern')]]} />
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-[14px] font-bold text-[#f3ece0]">{t('Language')}</span>
              <Choice value={prefs.lang} onChange={(l) => setPrefs({ lang: l })} options={[['id', 'Indonesia'], ['en', 'English']]} />
            </div>
            <div className="divide-y divide-white/5">
              <Switch on={prefs.sfx} onChange={(v) => setPrefs({ sfx: v })} label="Sound effects" />
              <Switch on={prefs.music} onChange={(v) => { setPrefs({ music: v }); syncMusic(); }} label="Ambient music" />
              {voiceAvailable() && <Switch on={prefs.voice !== false} onChange={(v) => setPrefs({ voice: v })} label="Voices" hint="The Mafia narrator and Luna speak" />}
              <Switch on={prefs.haptics !== false} onChange={(v) => setPrefs({ haptics: v })} label="Vibration" hint="Buzz on taps and big moments (Android phones)" />
              <Switch on={calmChosen()} onChange={(v) => setPrefs({ calm: v })} label="Reduce motion" hint="Stops looping effects and shaking. Easier on the eyes." />
              <Switch on={liteOn()} onChange={(v) => setPrefs(v ? { saver: true } : { saver: undefined, autoLite: false })} label="Battery saver" hint="Lite mode: borders and skins hold still, wishes show their result at once, no moving backgrounds or blur. Smoother on slower phones." />
              <Switch on={!!prefs.fps} onChange={(v) => setPrefs({ fps: v })} label="Show FPS" />
            </div>
            <div className="mt-2">
              <div className="flex justify-between text-[14px] font-bold text-[#f3ece0]"><span>{t('Volume')}</span><span className="text-[#c9bfae]">{Math.round(prefs.volume * 100)}%</span></div>
              <input type="range" min={0} max={100} value={Math.round(prefs.volume * 100)} onChange={(e) => { const v = Number(e.target.value) / 100; setPrefs({ volume: v }); setVolume(v); }} onPointerUp={() => sfx.notify()} className="mt-2 w-full accent-[#d9a21b]" />
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
