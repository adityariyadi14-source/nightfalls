import { t } from './lib/i18n';
import { GameIntro } from './components/GameIntro';
import { NewYear, NewYearLayer } from './screens/NewYear';
import { FriendRequestPopup, Friends, InvitePopup } from './screens/Friends';
import { ProfileHost } from './components/PlayerProfile';
import { startFriendNet } from './lib/friends';
import { XmasGameFx, XmasIntroLayer, XmasLayer } from './components/XmasFx';
import { FpsMeter } from './components/FpsMeter';
import { Suspense, lazy, useEffect, useState } from 'react';
/* Games, the wish screens and the room load as their own files, when first opened (the page itself stays small).
 * If one cannot be fetched because a new version replaced it, the page reloads once to pick the new one up. */
function load<T>(f: () => Promise<T>): Promise<T> {
  return f().then((m) => { try { sessionStorage.removeItem('nf.reloaded'); } catch { /* private mode */ } return m; }, (e) => {
    let again = false;
    try { again = !sessionStorage.getItem('nf.reloaded'); if (again) sessionStorage.setItem('nf.reloaded', '1'); } catch { /* private mode */ }
    if (again && navigator.onLine !== false) { location.reload(); return new Promise<T>(() => {}); }
    throw e;
  });
}
const UndercoverHub = lazy(() => load(() => import('./undercover/UndercoverHub')).then((m) => ({ default: m.UndercoverHub })));
const UndercoverLocal = lazy(() => load(() => import('./undercover/UndercoverHub')).then((m) => ({ default: m.UndercoverLocal })));
const UcTutorial = lazy(() => load(() => import('./undercover/UcTutorial')).then((m) => ({ default: m.UcTutorial })));
const ColdCaseHub = lazy(() => load(() => import('./coldcase/ColdCase')).then((m) => ({ default: m.ColdCaseHub })));
const ColdCaseLocal = lazy(() => load(() => import('./coldcase/ColdCase')).then((m) => ({ default: m.ColdCaseLocal })));
const SketchHub = lazy(() => load(() => import('./sketch/Sketch')).then((m) => ({ default: m.SketchHub })));
const SketchLocal = lazy(() => load(() => import('./sketch/Sketch')).then((m) => ({ default: m.SketchLocal })));
const CaseRun = lazy(() => load(() => import('./cases/Cases')).then((m) => ({ default: m.CaseRun })));
const CasesHub = lazy(() => load(() => import('./cases/Cases')).then((m) => ({ default: m.CasesHub })));
const DeepCoverHub = lazy(() => load(() => import('./deepcover/DeepCover')).then((m) => ({ default: m.DeepCoverHub })));
const DeepCoverRun = lazy(() => load(() => import('./deepcover/DeepCover')).then((m) => ({ default: m.DeepCoverRun })));
const DeepCoverBoard = lazy(() => load(() => import('./deepcover/Board')).then((m) => ({ default: m.DeepCoverBoard })));
const AlibiDaily = lazy(() => load(() => import('./alibi/Alibi')).then((m) => ({ default: m.AlibiDaily })));
const AlibiHub = lazy(() => load(() => import('./alibi/Alibi')).then((m) => ({ default: m.AlibiHub })));
const BlackjackTable = lazy(() => load(() => import('./casino/Casino')).then((m) => ({ default: m.BlackjackTable })));
const CasinoHub = lazy(() => load(() => import('./casino/Casino')).then((m) => ({ default: m.CasinoHub })));
const DiceTable = lazy(() => load(() => import('./casino/Casino')).then((m) => ({ default: m.DiceTable })));
const RouletteTable = lazy(() => load(() => import('./casino/Casino')).then((m) => ({ default: m.RouletteTable })));
const SlotsTable = lazy(() => load(() => import('./casino/Casino')).then((m) => ({ default: m.SlotsTable })));
const VaultHeist = lazy(() => load(() => import('./casino/Casino')).then((m) => ({ default: m.VaultHeist })));
const GachaScreen = lazy(() => load(() => import('./screens/GachaScreen')).then((m) => ({ default: m.GachaScreen })));
const AdminScreen = lazy(() => load(() => import('./screens/AdminScreen')).then((m) => ({ default: m.AdminScreen })));
const XmasEvent = lazy(() => load(() => import('./screens/XmasEvent')).then((m) => ({ default: m.XmasEvent })));
const OnlineRoom = lazy(() => load(() => import('./screens/OnlineRoom')).then((m) => ({ default: m.OnlineRoom })));
const LocalPlay = lazy(() => load(() => import('./screens/LocalPlay')).then((m) => ({ default: m.LocalPlay })));
const LocalSetup = lazy(() => load(() => import('./screens/LocalSetup')).then((m) => ({ default: m.LocalSetup })));
const PracticeSetup = lazy(() => load(() => import('./screens/PracticeSetup')).then((m) => ({ default: m.PracticeSetup })));
const RewardsScreen = lazy(() => load(() => import('./screens/RewardsScreen')).then((m) => ({ default: m.RewardsScreen })));
const StatsScreen = lazy(() => load(() => import('./screens/StatsScreen')).then((m) => ({ default: m.StatsScreen })));
const RulesScreen = lazy(() => load(() => import('./screens/RulesScreen')).then((m) => ({ default: m.RulesScreen })));
import { startEdges } from './lib/edges';
import { MotionConfig, motion } from 'framer-motion';
import { useCalm } from './lib/motion';
import { Background } from './components/Background';
import { Toasts } from './components/Toasts';
import { useRoute } from './lib/router';
import { unlockAudio, setMusicMood, setVolume } from './lib/audio';
import { getPrefs, usePrefs } from './lib/prefs';
import { Home } from './screens/Home';
import { ProfileScreen } from './screens/ProfileScreen';
import { Landing } from './screens/Landing';
import { useLook } from './lib/look';
import { Intro } from './components/Intro';
import { TutorialGate } from './components/SlideTutorial';
import { MainMenu } from './screens/MainMenu';
import { CreateRoom } from './screens/CreateRoom';
import { JoinRoom } from './screens/JoinRoom';
import { SettingsScreen } from './screens/SettingsScreen';
import { ProfileGate } from './screens/ProfileGate';
import { IntroScreen } from './screens/IntroScreen';
import { CorkBoard } from './undercover/kit';
import { bootCloud } from './lib/cloud';
import { ROOMS_AVAILABLE } from './lib/env';

export default function App() {
  // friends can see you online, add you by your code and invite you, whenever the app is open
  useEffect(() => { const id = setTimeout(() => startFriendNet(), 2500); return () => clearTimeout(id); }, []);
  useEffect(() => { startEdges(); }, []);
  const parsed = useRoute();
  const [initialRoute] = useState(parsed.name);
  const route = !ROOMS_AVAILABLE && ['create', 'join', 'room'].includes(parsed.name) ? { name: 'menu' as const } : parsed;
  const prefs = usePrefs();
  const look = useLook();
  const calm = useCalm();
  useEffect(() => { document.documentElement.classList.toggle('calm', calm); }, [calm]);
  useEffect(() => {
    const unlock = () => {
      unlockAudio();
      setVolume(prefs.volume);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);
  useEffect(() => bootCloud(), []);
  useEffect(() => {
    if (!['room', 'local-play'].includes(route.name)) setMusicMood('menu');
  }, [route.name]);

  const inGame = route.name === 'room' || route.name === 'local-play';
  const ucRoute = route.name.startsWith('undercover') && route.name !== 'undercover-join';
  const routes = () => (
    <Suspense fallback={<Loading />}>
          {route.name === 'landing' && (look === 'classic' ? <Landing /> : <Home />)}
          {route.name === 'menu' && <><MainMenu /><TutorialGate game="mafia" /><GameIntro game="mafia" /></>}
          {(route.name === 'create' || route.name === 'join') && !prefs.onboarded && <ProfileGate joining={route.name === 'join' ? route.code : undefined} />}
          {route.name === 'create' && prefs.onboarded && <CreateRoom />}
          {route.name === 'join' && prefs.onboarded && <JoinRoom initialCode={route.code} />}
          {route.name === 'room' && <OnlineRoom />}
          {route.name === 'local-setup' && <LocalSetup />}
          {route.name === 'local-play' && <LocalPlay />}
          {route.name === 'stats' && <StatsScreen />}
          {route.name === 'settings' && <SettingsScreen />}
          {route.name === 'rules' && <RulesScreen />}
          {route.name === 'intro' && <IntroScreen />}
          {route.name === 'practice' && <PracticeSetup />}
          {route.name === 'undercover' && <><UndercoverHub /><GameIntro game="undercover" /></>}
          {route.name === 'coldcase' && <><ColdCaseHub /><TutorialGate game="coldcase" /><GameIntro game="coldcase" /></>}
          {route.name === 'sketch' && <><SketchHub /><TutorialGate game="sketch" /><GameIntro game="sketch" /></>}
          {route.name === 'cases' && <><CasesHub /><TutorialGate game="cases" /><GameIntro game="cases" /></>}
          {route.name === 'deepcover' && !route.mode && <><DeepCoverHub /><TutorialGate game="deepcover" /><GameIntro game="deepcover" /></>}
          {route.name === 'deepcover' && route.mode === 'board' && <DeepCoverBoard />}
          {route.name === 'deepcover' && route.mode && route.mode !== 'board' && <DeepCoverRun key={`${route.mode}-${route.n ?? ''}`} run={route.mode === 'daily' ? { mode: 'daily' } : { mode: 'ascent', n: (route.n ?? 0) as 7 } } />}
          {route.name === 'casino' && !route.table && <><CasinoHub /><TutorialGate game="casino" /><GameIntro game="casino" /></>}
          {route.name === 'casino' && route.table === 'blackjack' && <BlackjackTable />}
          {route.name === 'casino' && route.table === 'roulette' && <RouletteTable />}
          {route.name === 'casino' && route.table === 'slots' && <SlotsTable />}
          {route.name === 'casino' && route.table === 'dice' && <DiceTable />}
          {route.name === 'casino' && route.table === 'heist' && <VaultHeist />}
          {route.name === 'case' && <CaseRun key={route.id} id={route.id} />}
          {route.name === 'sketch-local' && <SketchLocal />}
          {route.name === 'coldcase-local' && <ColdCaseLocal />}
          {route.name === 'undercover-local' && <UndercoverLocal />}
          {route.name === 'undercover-intro' && <UcTutorial />}
          {route.name === 'gacha' && <GachaScreen tab="wish" />}
          {route.name === 'closet' && <GachaScreen tab="closet" />}
          {route.name === 'profile' && <ProfileScreen />}
          {route.name === 'admin' && <AdminScreen />}
          {route.name === 'alibi' && <><AlibiHub /><TutorialGate game="alibi" /><GameIntro game="alibi" /></>}
          {route.name === 'alibi-daily' && <AlibiDaily />}
          {route.name === 'shop' && <GachaScreen tab="shop" />}
          {route.name === 'account' && <ProfileScreen />}
          {route.name === 'rewards' && <RewardsScreen />}
          {route.name === 'christmas' && <XmasEvent />}
          {route.name === 'newyear' && <NewYear />}
          {route.name === 'friends' && <Friends />}
          {route.name === 'undercover-join' && <JoinRoom back="/undercover" />}
    </Suspense>
  );
  return (
    <MotionConfig reducedMotion={calm ? 'always' : 'never'}>
      {!inGame && route.name !== 'landing' && route.name !== 'deepcover' && route.name !== 'local-setup' && route.name !== 'gacha' && route.name !== 'closet' && route.name !== 'profile' && route.name !== 'admin' && route.name !== 'alibi' && route.name !== 'alibi-daily' && route.name !== 'join' && route.name !== 'undercover-join' && route.name !== 'shop' && route.name !== 'account' && route.name !== 'rewards' && route.name !== 'christmas' && route.name !== 'newyear' && route.name !== 'friends' && <Background uc={ucRoute} rain={route.name === 'menu'} />}
      <Toasts />
      <XmasLayer route={route.name} inGame={inGame} />
      <FpsMeter />
      <NewYearLayer inGame={inGame} />
      <InvitePopup />
      <FriendRequestPopup />
      <ProfileHost />
      {route.name === 'undercover-local' && <XmasGameFx game="uc" />}
      {initialRoute === 'landing' && <><Intro /><XmasIntroLayer /></>}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.28, ease: 'easeOut' }} key={route.name + ('table' in route ? route.table ?? '' : '') + ('mode' in route ? `${route.mode ?? ''}${'n' in route ? route.n ?? '' : ''}` : '')} className={`min-h-full ${ucRoute ? 'uc' : ''}`}>
          {ucRoute ? <CorkBoard>{routes()}</CorkBoard> : routes()}
        </motion.div>
    </MotionConfig>
  );
}

/** while a game's file is on its way (a moment, once; after that it is cached) */
function Loading() {
  return (
    <motion.div className="fixed inset-0 z-[5] flex flex-col items-center justify-center gap-3 bg-[#060607]" aria-busy="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 0.3 }}>
      <span className="nf-loadspin block h-7 w-7 rounded-full border-2 border-white/10 border-t-[#d9a21b]" />
      <span className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/45">{t('Loading…')}</span>
    </motion.div>
  );
}
