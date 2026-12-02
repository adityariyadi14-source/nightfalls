import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Group, IOS, IosButton, IosPage, LargeTitle, NavBar, Segmented, SPRING } from '../components/ios';
import { t } from '../lib/i18n';
import { toast } from '../lib/toast';
import { adminKey, fetchAdmin, setAdminKey } from '../deepcover/remote';
import type { AdminStats, Judged } from '../deepcover/remote';
import { PROMPTS } from '../../deepcover/data';

/* ============================================================ admin
 * For the owner only (opened at #admin, locked by the ADMIN_KEY secret in the Worker):
 * how much of today's AI budget is used, how many played the Daily, and every answer Claude judged
 * lately. Accepted answers can be copied as a list to add to the game's own files, so the same word
 * never costs an AI call again. */

const qOf = (id: string) => PROMPTS.find((p) => p.id === id)?.q.replace(/^Sebutkan /, '') ?? id;

export function AdminScreen() {
  const [key, setKey] = useState(adminKey());
  const [draft, setDraft] = useState('');
  const [data, setData] = useState<AdminStats | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'locked' | 'busy' | 'offline'>('idle');
  const [tab, setTab] = useState<'ok' | 'no'>('ok');
  const load = async (k: string) => {
    setState('loading');
    const r = await fetchAdmin(k);
    if (r === 'locked') { setState('locked'); setAdminKey(''); setKey(''); return; }
    if (r === 'busy') { setState('busy'); return; }
    if (!r) { setState('offline'); return; }
    setData(r); setState('idle');
  };
  useEffect(() => { if (key) load(key); }, [key]);
  const list: Judged[] = data ? (tab === 'ok' ? data.accepted : data.rejected) : [];
  const copy = async () => {
    // grouped by case, ready to paste to Claude: "case-id: answer (tier) | answer (tier)"
    const by = new Map<string, string[]>();
    for (const j of data?.accepted ?? []) by.set(j.q, [...(by.get(j.q) ?? []), `${j.a} (${j.t})`]);
    const text = [...by.entries()].map(([q, a]) => `${q}: ${a.join(' | ')}`).join('\n');
    try { await navigator.clipboard.writeText(text); toast(t('Copied!'), 'success'); } catch { toast(text.slice(0, 400), 'info', 8000); }
  };
  return (
    <div className="relative min-h-full" style={{ background: 'linear-gradient(180deg, #07070f, #000 70%)' }}>
      <IosPage>
        <NavBar back="/" backLabel="Nightfalls" right={key ? <button type="button" onClick={() => { setAdminKey(''); setKey(''); setData(null); }} className="h-11 px-1 text-[17px]" style={{ color: '#ff453a' }}>{t('Lock')}</button> : undefined} />
        <LargeTitle sub={t('Only for the owner. Numbers come straight from the Worker.')}>Admin</LargeTitle>
        {!key ? (
          <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) { setAdminKey(draft.trim()); setKey(draft.trim()); setDraft(''); } }}>
            <Group header={t('Admin key')} footer={state === 'locked' ? t('That key is not right.') : state === 'busy' ? t('Too many tries. Wait a minute.') : t('The ADMIN_KEY secret you set in Cloudflare.')}>
              <div className="px-4"><input id="admin-key" type="password" value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" className="h-11 w-full bg-transparent text-[17px] outline-none" style={{ color: IOS.label }} aria-label={t('Admin key')} /></div>
            </Group>
            <IosButton submit className="mt-6 w-full" disabled={!draft.trim()}>{t('Open')}</IosButton>
          </form>
        ) : !data ? (
          <p className="mt-10 text-center text-[15px]" style={{ color: IOS.label2 }}>{state === 'offline' ? t('Cannot reach the server. Check your connection.') : t('Loading…')}</p>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([[t('AI checks today'), `${data.aiToday}/${data.aiLimit}`, data.aiToday > data.aiLimit * 0.8 ? '#ff453a' : '#30d158'], [t('Daily players today'), String(data.boardToday), '#9db8ff'], [t('Yesterday'), String(data.boardYesterday), '#9db8ff'], [t('New answers accepted'), String(data.accepted.length), '#ffd60a']] as const).map(([l, v, c], k) => (
                <motion.div key={l} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: k * 0.04 }} className="rounded-[16px] px-4 py-3" style={{ background: IOS.cell }}>
                  <div className="text-[13px]" style={{ color: IOS.label2 }}>{l}</div>
                  <div className="mt-0.5 text-[24px] font-bold tabular-nums" style={{ color: c }}>{v}</div>
                </motion.div>
              ))}
            </div>
            <div className="mt-6 flex items-center gap-3">
              <div className="flex-1"><Segmented id="admin-tab" value={tab} onChange={setTab} options={[{ value: 'ok', label: t('Accepted') }, { value: 'no', label: t('Rejected') }]} /></div>
              <IosButton size="medium" kind="gray" onClick={() => load(key)}>{t('Refresh')}</IosButton>
            </div>
            <Group header={tab === 'ok' ? t('Answers the AI accepted (add them to the files to save money)') : t('Answers the AI turned away')} footer={tab === 'ok' && data.accepted.length ? undefined : undefined}>
              {list.length === 0 ? <div className="px-4 py-6 text-center text-[15px]" style={{ color: IOS.label2 }}>{t('Nothing yet.')}</div> : list.map((j, k) => (
                <div key={`${j.q}-${j.a}-${k}`} className="ios-row px-4 py-2.5" style={{ boxShadow: k ? `inset 0 0.5px 0 ${IOS.sep}` : undefined }}>
                  <div className="flex items-baseline justify-between gap-3"><span className="truncate text-[17px]">{j.a}</span>{j.ok ? <span className="shrink-0 text-[13px] font-semibold" style={{ color: '#ffd60a' }}>tier {j.t}</span> : null}</div>
                  <div className="truncate text-[13px]" style={{ color: IOS.label2 }}>{qOf(j.q)}{j.at ? ` · ${new Date(j.at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}</div>
                </div>
              ))}
            </Group>
            {tab === 'ok' && data.accepted.length > 0 && <IosButton className="mt-6 w-full" kind="tinted" onClick={copy}>{t('Copy the list to add to the files')}</IosButton>}
          </>
        )}
      </IosPage>
    </div>
  );
}
