import { useState } from 'react';
import { motion } from 'framer-motion';
import { ProfileShowcase, useWide } from './ProfileShowcase';
import { MyFlex } from '../components/PlayerProfile';
import { Avatar } from '../components/Avatar';
import { Group, IOS, IosButton, IosPage, NavBar, Row, SPRING } from '../components/ios';
import { navigate } from '../lib/router';
import { t } from '../lib/i18n';
import { getPrefs, usePrefs } from '../lib/prefs';
import { stats } from '../lib/progress';
import { wallet, FRAMES, myFrame } from '../lib/cosmetics';
import { toast } from '../lib/toast';
import { sfx } from '../lib/audio';
import { useLook } from '../lib/look';
import { ProfileClassic } from './ProfileClassic';
import { AccountGroup, EditProfile } from './AccountScreen';
import { ACHIEVEMENTS, achState } from '../lib/progress';

/* ============================================================ profile
 * Every game's numbers in one place, and a card to share: a 1080×1350 picture drawn on a canvas with
 * your name and your best numbers, sent through the phone's share sheet (or downloaded). */

const fmt = (n: number) => Math.round(n).toLocaleString('id-ID');

export function numbers() {
  const p = getPrefs();
  const s = stats();
  const dc = p.deepcover;
  const days = Object.keys(dc?.daily ?? {}).sort();
  // the Daily streak: consecutive days ending today or yesterday
  let streak = 0;
  if (days.length) {
    const set = new Set(days);
    const d = new Date();
    const key = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    if (!set.has(key(d))) d.setDate(d.getDate() - 1);
    while (set.has(key(d))) { streak++; d.setDate(d.getDate() - 1); }
  }
  const eclipses = Object.values(dc?.daily ?? {}).reduce((a, x) => a + x.tiers.filter((n) => n === 6).length, 0);
  const caseStars = Object.values(p.cases?.story ?? {}).reduce((a, n) => a + n, 0);
  const caseDays = Object.keys(p.cases?.daily ?? {}).length;
  return {
    games: s.games, wins: s.wins, rate: s.games ? Math.round((s.wins / s.games) * 100) : 0, online: s.onlineGames,
    mafia: s.mafiaGames, uc: s.ucGames, streak, dcBest: dc?.best ?? 0, dcDays: days.length, eclipses,
    caseStars, caseDays, casinoBest: p.casino?.best ?? 0, heists: p.casino?.heists ?? 0,
    owned: wallet().owned.length, of: FRAMES.length
  };
}

function Tile({ label, value, tint, k }: { label: string; value: string; tint: string; k: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.03 * k }} className="rounded-[16px] px-4 py-3" style={{ background: IOS.cell }}>
      <div className="text-[13px] leading-[18px]" style={{ color: IOS.label2 }}>{label}</div>
      <div className="mt-0.5 text-[24px] font-bold tabular-nums tracking-[-0.02em]" style={{ color: tint, fontFamily: IOS.display }}>{value}</div>
    </motion.div>
  );
}

/** Draw the share card. */
async function cardBlob(): Promise<Blob | null> {
  const p = getPrefs();
  const n = numbers();
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  if (!g) return null;
  const sky = g.createLinearGradient(0, 0, 0, 1350);
  sky.addColorStop(0, '#141a3c'); sky.addColorStop(0.6, '#05060c'); sky.addColorStop(1, '#000');
  g.fillStyle = sky; g.fillRect(0, 0, 1080, 1350);
  for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(255,255,255,${0.2 + (k % 5) * 0.12})`; g.fillRect((k * 379) % 1080, (k * 211) % 700, k % 7 ? 2 : 4, k % 7 ? 2 : 4); }
  const glow = g.createRadialGradient(820, 260, 20, 820, 260, 300);
  glow.addColorStop(0, 'rgba(238,241,250,0.35)'); glow.addColorStop(1, 'rgba(238,241,250,0)');
  g.fillStyle = glow; g.fillRect(500, 0, 580, 600);
  const moon = g.createRadialGradient(790, 230, 10, 820, 260, 110);
  moon.addColorStop(0, '#ffffff'); moon.addColorStop(0.45, '#eef1fa'); moon.addColorStop(1, '#c4cbe0');
  g.fillStyle = moon; g.beginPath(); g.arc(820, 260, 110, 0, Math.PI * 2); g.fill();
  const font = (w: number, s: number) => `${w} ${s}px -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif`;
  g.fillStyle = 'rgba(235,235,245,0.6)'; g.font = font(600, 36); g.fillText('NIGHTFALLS', 90, 150);
  g.fillStyle = '#fff'; g.font = font(800, 96); g.fillText(p.name.slice(0, 16), 90, 470);
  g.fillStyle = 'rgba(235,235,245,0.6)'; g.font = font(500, 40); g.fillText(`${fmt(n.games)} ${t('games')} · ${n.rate}% ${t('wins')}`, 90, 540);
  const tiles: [string, string, string][] = [
    [t('Deep Cover best'), `${fmt(n.dcBest)} m`, '#9db8ff'], [t('Daily streak'), `${n.streak} 🔥`, '#ff9f0a'],
    [t('Eclipse answers'), String(n.eclipses), '#ffe7a8'], [t('Mafia games'), String(n.mafia), '#ff453a'],
    [t('Undercover games'), String(n.uc), '#ff9f0a'], [t('Collection'), `${n.owned}/${n.of}`, '#bf5af2']
  ];
  tiles.forEach(([label, value, tint], k) => {
    const x = 90 + (k % 2) * 460, y = 640 + Math.floor(k / 2) * 190;
    g.fillStyle = 'rgba(28,28,30,0.85)';
    g.beginPath(); g.roundRect(x, y, 440, 170, 32); g.fill();
    g.fillStyle = 'rgba(235,235,245,0.6)'; g.font = font(500, 34); g.fillText(label, x + 36, y + 62);
    g.fillStyle = tint; g.font = font(800, 60); g.fillText(value, x + 36, y + 136);
  });
  g.fillStyle = 'rgba(235,235,245,0.45)'; g.font = font(600, 34); g.fillText('nightfalls.my.id', 90, 1280);
  return new Promise((r) => c.toBlob((b) => r(b), 'image/png'));
}

export async function shareCard() {
  const blob = await cardBlob();
  if (!blob) { toast(t('Could not draw the card.'), 'warn'); return; }
  const file = new File([blob], 'nightfalls-profile.png', { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  try {
    if (nav.canShare?.({ files: [file] })) { await nav.share({ files: [file], title: 'Nightfalls' }); return; }
  } catch { /* cancelled: fall through to a download */ }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'nightfalls-profile.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(t('Profile card saved'), 'success');
}

export function ProfileScreen() {
  const look = useLook();
  const wide = useWide();
  const [list, setList] = useState(false);
  if (wide && !list) return <ProfileShowcase onEdit={() => setList(true)} />;
  const page = look === 'classic' ? <ProfileClassic wide={wide} /> : <ProfileModern wide={wide} />;
  if (!wide) return page;
  return (
    <>
      {page}
      <button type="button" data-back-showcase onClick={() => { sfx.click(); setList(false); window.scrollTo(0, 0); }} className="fixed bottom-5 right-5 z-[40] rounded-full border border-white/15 bg-black/70 px-4 py-2.5 text-[14px] font-semibold text-white shadow-lg backdrop-blur" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>✦ {t('Showcase')}</button>
    </>
  );
}

function ProfileModern({ wide }: { wide?: boolean }) {
  const prefs = usePrefs();
  const n = numbers();
  const tiles: [string, string, string][] = [
    [t('Games played'), fmt(n.games), IOS.label], [t('Wins'), `${fmt(n.wins)} · ${n.rate}%`, '#30d158'],
    [t('Deep Cover best'), `${fmt(n.dcBest)} m`, '#9db8ff'], [t('Daily streak'), `${n.streak} 🔥`, '#ff9f0a'],
    [t('Eclipse answers'), String(n.eclipses), '#ffe7a8'], [t('Deep Cover days'), String(n.dcDays), '#9db8ff'],
    [t('Mafia games'), String(n.mafia), '#ff453a'], [t('Undercover games'), String(n.uc), '#ff9f0a'],
    [t('Case stars'), `${n.caseStars} ★`, '#30d158'], [t('Daily cases solved'), String(n.caseDays), '#30d158'],
    [t('Casino best'), fmt(n.casinoBest), '#ff375f'], [t('Vaults cracked'), String(n.heists), '#ff375f']
  ];
  return (
    <div className="relative min-h-full" style={{ background: 'radial-gradient(80% 45% at 50% 0%, rgba(94,92,230,0.22), transparent 70%), linear-gradient(180deg, #07070f, #000 70%)' }}>
      <IosPage wide={wide}>
        <NavBar back="/" backLabel="Nightfalls" title={t('Profile')} right={<button type="button" onClick={() => { sfx.click(); document.getElementById('edit-profile')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} className="h-11 px-1 text-[17px]" style={{ color: IOS.blue }}>{t('Edit')}</button>} />
        <motion.div className="mt-12 flex flex-col items-center text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
          <button type="button" aria-label={t('Change photo')} onClick={() => window.dispatchEvent(new Event('nf-pick-photo'))} className="relative rounded-full active:opacity-70">
            <Avatar index={prefs.avatar} photo={prefs.photo} frame={myFrame()} size={96} />
            <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full text-[13px]" style={{ background: IOS.blue, boxShadow: '0 0 0 3px #000' }}>📷</span>
          </button>
          <h1 className="mt-14 text-[28px] font-bold tracking-[-0.02em]" style={{ fontFamily: IOS.display }}>{prefs.name}</h1>
          <p className="text-[15px]" style={{ color: IOS.label2 }}>{prefs.cloudUid ? t('Signed in · progress is saved') : t('Guest · sign in to keep your progress')}</p>
          <IosButton id="share-card" className="mt-4" size="medium" kind="tinted" onClick={shareCard}>↗ {t('Share profile card')}</IosButton>
        </motion.div>
        <div className={wide ? 'mt-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6' : ''}>
        <div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {tiles.map(([label, value, tint], k) => <Tile key={label} label={label} value={value} tint={tint} k={k} />)}
        </div>
        <MyFlex />
        <Group header={t('More')}>
          <Row icon="🎩" iconBg="#ff453a" title={t('Mafia match history')} onClick={() => navigate('/stats')} />
          <Row icon="🏆" iconBg="#9db8ff" title={t('Deep Cover leaderboard')} onClick={() => navigate('/deepcover-board')} />
          <Row icon="👔" iconBg="#5e5ce6" title={t('Closet')} value={`${n.owned}/${n.of}`} onClick={() => navigate('/closet')} />
          <Row icon="🎖️" iconBg="#ff9f0a" title={t('Achievements')} value={`${ACHIEVEMENTS.filter((a) => achState(a).claimed).length}/${ACHIEVEMENTS.length}`} onClick={() => navigate('/rewards')} />
        </Group>
        </div>
        <div className={wide ? 'lg:sticky lg:top-2' : ''}>
        <div id="edit-profile" style={{ scrollMarginTop: 60 }}><EditProfile /></div>
        <AccountGroup />
        </div>
        </div>
      </IosPage>
    </div>
  );
}
