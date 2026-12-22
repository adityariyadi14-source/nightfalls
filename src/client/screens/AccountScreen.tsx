import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Avatar, AVATARS } from '../components/Avatar';
import { Group, IOS, Row, Toggle } from '../components/ios';
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs';
import { navigate } from '../lib/router';
import { sfx } from '../lib/audio';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { cloudEnabled, preloadCloud, resetPassword, signInEmail, signInGoogle, signOutCloud, signUpEmail, useCloud } from '../lib/cloud';
import { syncProfile, myFrame } from '../lib/cosmetics';
import { fileToSource, isPixelPhoto, renderPhoto } from '../lib/photo';

/** Small round button in the corner: your face, or "Sign in". */
export function AccountChip() {
  const prefs = usePrefs();
  return (
    <button type="button" onClick={() => { sfx.click(); navigate('/profile'); }} className="flex items-center gap-2 rounded-full border border-white/15 bg-black/50 py-1 pl-1 pr-3 text-[12px] text-[#f3ece0]">
      <span className={prefs.frame ? 'flex h-7 w-11 shrink-0 items-center justify-center' : 'flex'}>
        <Avatar index={prefs.avatar} photo={prefs.photo} frame={myFrame()} size={prefs.frame ? 21 : 28} ring={false} />
      </span>
      <span className="max-w-[7rem] truncate">{prefs.name}</span>
      {!prefs.cloudUid && <span className="rounded-full bg-[#d9a21b] px-1.5 text-[10px] font-bold uppercase text-[#2a1805]">{t('Sign in')}</span>}
    </button>
  );
}

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** The profile editor: name, photo or portrait, pixel look, frames. Lives on the one Profile page. */
export function EditProfile() {
  const prefs = usePrefs();
  const [name, setName] = useState(prefs.name);
  const [pickPortrait, setPickPortrait] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setName(prefs.name); }, [prefs.name]);
  useEffect(() => {
    const open = () => fileRef.current?.click();
    window.addEventListener('nf-pick-photo', open);
    return () => window.removeEventListener('nf-pick-photo', open);
  }, []);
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
    <>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
      <Group header={t('Edit profile')}>
        <div className="flex items-center gap-3 px-4 py-2">
          <span className="shrink-0 text-[17px]">{t('Name')}</span>
          <input id="profile-name" aria-label={t('Display name')} className="min-w-0 flex-1 bg-transparent py-1.5 text-right text-[17px] outline-none" style={{ color: IOS.label2 }} value={name} maxLength={18} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </div>
        <Row icon="📷" iconBg="#0a84ff" title={prefs.photo ? t('Change photo') : t('Upload photo')} onClick={() => { sfx.click(); fileRef.current?.click(); }} />
        {prefs.photo
          ? <>
              <Row title={t('Pixelate my photo')} subtitle={t('Turns your photo into a pixel portrait')} chevron={false}><Toggle label={t('Pixelate my photo')} on={isPixelPhoto(prefs.photo) || !!prefs.photoPixel} onChange={setPixel} /></Row>
              <Row title={t('Remove photo')} tint="#ff453a" chevron={false} onClick={() => { setPrefs({ photo: undefined, photoSrc: undefined }); syncProfile(); sfx.click(); }} />
            </>
          : <Row icon="🎭" iconBg="#5e5ce6" title={t('Choose a portrait')} value={pickPortrait ? '▾' : undefined} chevron={!pickPortrait} onClick={() => { sfx.click(); setPickPortrait((v) => !v); }} />}
        <AnimatePresence initial={false}>
          {pickPortrait && !prefs.photo && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="grid grid-cols-6 gap-2 px-4 pb-3 pt-1 sm:grid-cols-8">
                {AVATARS.map((i) => (
                  <button key={i} type="button" aria-label={`Portrait ${i + 1}`} onClick={() => { sfx.select(); setPrefs({ avatar: i }); syncProfile(); }} className="rounded-[8px] p-1" style={{ background: prefs.avatar === i ? 'rgba(10,132,255,0.3)' : 'rgba(255,255,255,0.05)', outline: prefs.avatar === i ? `2px solid ${IOS.blue}` : undefined }}><Avatar index={i} size={38} ring={false} /></button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <Row icon="🖼️" iconBg="#bf5af2" title={t('Frames & closet')} subtitle={t('Change the frame around your photo')} onClick={() => { sfx.click(); navigate('/closet'); }} />
      </Group>
    </>
  );
}

/** Sign-in, as an iOS group. */
export function AccountGroup() {
  const prefs = usePrefs();
  const cloud = useCloud();
  useEffect(() => { preloadCloud(); if (!getPrefs().issuedAt) setPrefs({ issuedAt: Date.now() }); }, []);
  const signedIn = !!cloud.user || !!prefs.cloudUid;
  return (
    <Group header={t('Account')} footer={signedIn ? t('Stardust, frames, missions and your name follow you to any device you sign in on.') : t('Stardust and frames you already have on this device are added to your account when you sign in.')}>
      <div className="px-4 py-4" data-account><LoginBox /></div>
    </Group>
  );
}

/** Sign in with Google or email, or (when signed in) the account and sign out. */
export function LoginBox({ classic }: { classic?: boolean } = {}) {
  const prefs = usePrefs();
  const cloud = useCloud();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await f();
      if (ok) toast(t(ok), 'success');
      sfx.stamp();
    } catch (e) {
      sfx.error();
      toast(t((e as Error).message), 'warn', 6000);
    } finally {
      setBusy(false);
    }
  };
  const signedIn = !!cloud.user || !!prefs.cloudUid;
  const input = 'w-full rounded-[10px] border border-white/15 bg-black/40 px-4 py-3 text-[15px] text-[#f3ece0] outline-none placeholder:text-[#8c8173] focus:border-[#0a84ff]';
  const accent = classic ? 'text-[#ffe08a] underline underline-offset-4' : 'text-[#0a84ff]';
  if (!cloudEnabled) {
    return <p className="text-[13px] leading-relaxed text-[#c9bfae]">{t('The game owner still has to connect a Firebase project. Until then your Stardust and frames are saved on this device only.')}</p>;
  }
  if (signedIn) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-[10px] bg-white/5 px-4 py-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white"><GoogleG /></span>
          <div className="min-w-0 flex-1"><div className="text-[11px] uppercase tracking-[0.2em] text-[#8c8173]">{t('Signed in as')}</div><div className="truncate text-[14px] font-bold text-[#f3ece0]">{prefs.cloudEmail ?? cloud.user?.email ?? ''}</div></div>
        </div>
        <button type="button" disabled={busy} onClick={() => run(signOutCloud, 'Signed out.')} className="w-full rounded-[10px] border border-white/15 py-3 text-[14px] text-[#c9bfae]">{t('Sign out')}</button>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[#c9bfae]">{t('Sign in to keep your Stardust, frames and name on every device.')}</p>
      <button type="button" disabled={busy} onClick={() => run(signInGoogle)} className="flex w-full items-center justify-center gap-3 rounded-[10px] bg-white py-3 text-[15px] font-bold text-[#1f1f1f] active:opacity-80 disabled:opacity-60">
        <GoogleG /> {t('Continue with Google')}
      </button>
      <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-[#8c8173]"><span className="h-px flex-1 bg-white/15" />{t('or with email')}<span className="h-px flex-1 bg-white/15" /></div>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => (mode === 'in' ? signInEmail(email, pw) : signUpEmail(email, pw)), mode === 'up' ? 'Account created!' : undefined); }}>
        <input className={input} type="email" autoComplete="email" placeholder={t('Email')} value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} placeholder={t('Password (6+ characters)')} value={pw} onChange={(e) => setPw(e.target.value)} />
        <button type="submit" disabled={busy || !email || pw.length < 6} className={classic ? "w-full rounded-[10px] bg-gradient-to-b from-[#d42a24] to-[#8e110e] py-3 font-['Anton'] text-[18px] uppercase text-white shadow-[0_5px_0_#4f0806] disabled:opacity-50" : 'w-full rounded-[10px] bg-[#0a84ff] py-3 text-[17px] font-semibold text-white disabled:opacity-50'}>{mode === 'in' ? t('Sign in') : t('Create account')}</button>
      </form>
      <div className="flex justify-between text-[13px]">
        <button type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')} className={accent}>{mode === 'in' ? t('New here? Create an account') : t('Already have an account? Sign in')}</button>
        {mode === 'in' && <button type="button" disabled={!email || busy} onClick={() => run(() => resetPassword(email), 'Check your email for a reset link.')} className="text-[#8c8173] disabled:opacity-40">{t('Forgot password?')}</button>}
      </div>
    </div>
  );
}
