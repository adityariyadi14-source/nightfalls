import Anthropic from '@anthropic-ai/sdk';
import { codeOk, dayKey, parseVerdict, readRequest, SYSTEM_PROMPT, userPrompt, verdictKey, verdictTtl } from './logic';
import type { Verdict } from './logic';
import { boardKey, rankBoard, readSubmit, scoreDay, sumWeek, weekOf } from './board';
import type { Entry } from './board';
import { isLineId, LINES } from '../../src/shared/voice';
import { handleRooms } from './rooms';
export { RoomObject } from './rooms';

/* Deep Cover answer checker, a Cloudflare Worker.
 * POST /check {promptId, question, answer} → {valid, name, tier}
 * Verdicts are kept in KV, so a word is judged once and every player gets the same result.
 * The API key never leaves this Worker. */

interface KV {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number; metadata?: unknown }): Promise<void>;
  list(opts: { prefix: string; cursor?: string; limit?: number }): Promise<{ keys: { name: string; metadata?: unknown }[]; list_complete: boolean; cursor?: string }>;
}
interface Env {
  /** the game rooms, one Durable Object each (see rooms.ts) */
  ROOMS?: { idFromName(n: string): unknown; get(id: unknown): { fetch(r: Request | string, init?: RequestInit): Promise<Response> } };
  ANTHROPIC_API_KEY: string;
  VERDICTS: KV;
  /** comma-separated origins allowed to call this, e.g. "https://nightfalls.my.id" ("*" for any) */
  ALLOWED_ORIGINS?: string;
  /** most new verdicts (Claude calls) per day, across all players */
  DAILY_LIMIT?: string;
  /** most checks per minute from one address */
  PER_MINUTE?: string;
  /** most new verdicts per day from one address, so one player cannot use up the day's budget */
  PER_DAY?: string;
  /** secret: the codes that open Ascent, comma-separated (one per friend, say); remove one to take it back */
  ACCESS_CODES?: string;
  /** secret: the admin key for /admin (the dashboard in the game) */
  ADMIN_KEY?: string;
  /** secret: ElevenLabs key for the narrator and Luna's voice (GET /tts) */
  ELEVENLABS_API_KEY?: string;
  /** ElevenLabs voice ids (from the Voice Library), so you can pick the voices without touching code */
  NARRATOR_VOICE?: string;
  LUNA_VOICE?: string;
  /** optional English voices; when empty, English uses the same voice as Indonesian */
  NARRATOR_VOICE_EN?: string;
  LUNA_VOICE_EN?: string;
  /** Cloudflare Realtime TURN key (dashboard: Realtime → TURN Server): its id (a plain var) and API token (a secret) */
  TURN_KEY_ID?: string;
  TURN_KEY_API_TOKEN?: string;
  /** most new voice clips made per day (each line is made once, then cached) */
  TTS_DAILY_LIMIT?: string;
}

// stand-in voices from ElevenLabs' default set until you choose your own in wrangler.toml
const DEFAULT_VOICES = { narrator: 'pNInz6obpgDQGcFmaJgB', luna: 'jBpfuIE2acCO8z3wKNLl' };

/** GET /tts?line=night&lang=id → audio/mpeg. Only the fixed lines in src/shared/voice.ts; each is made once. */
async function tts(req: Request, env: Env, url: URL, headers: Record<string, string>): Promise<Response> {
  if (!env.ELEVENLABS_API_KEY) return json({ error: 'voice not set up' }, 404, headers);
  const line = url.searchParams.get('line') ?? '';
  const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'id';
  if (!isLineId(line)) return json({ error: 'unknown line' }, 400, headers);
  const def = LINES[line];
  const base = def.voice === 'luna' ? env.LUNA_VOICE || DEFAULT_VOICES.luna : env.NARRATOR_VOICE || DEFAULT_VOICES.narrator;
  const english = def.voice === 'luna' ? env.LUNA_VOICE_EN : env.NARRATOR_VOICE_EN;
  const voice = lang === 'en' && english ? english : base;
  const key = `tts:${voice}:${lang}:${line}`;
  const audioHeaders = { ...headers, 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=3600' };
  const kv = env.VERDICTS as unknown as { get(k: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>; put(k: string, v: ArrayBuffer): Promise<void> };
  const kept = await kv.get(key, 'arrayBuffer');
  if (kept) return new Response(kept, { status: 200, headers: audioHeaders });
  const day = new Date().toISOString().slice(0, 10);
  if ((await bump(env, `ttsday:${day}`, 172800)) > Number(env.TTS_DAILY_LIMIT ?? '60')) return json({ error: 'voice limit reached for today' }, 429, headers);
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: def[lang],
      model_id: 'eleven_multilingual_v2',
      voice_settings: def.voice === 'luna' ? { stability: 0.35, similarity_boost: 0.8, style: 0.6 } : { stability: 0.5, similarity_boost: 0.8, style: 0.35 }
    })
  });
  if (!r.ok) return json({ error: 'voice service error', status: r.status }, 502, headers);
  const audio = await r.arrayBuffer();
  await kv.put(key, audio);
  return new Response(audio, { status: 200, headers: audioHeaders });
}

const SITE_ORIGINS = ['https://nightfalls.my.id', 'https://www.nightfalls.my.id', 'http://nightfalls.my.id', 'http://www.nightfalls.my.id', 'https://adityariyadi14-source.github.io'];

function cors(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  // the site's own addresses are always welcome, whatever ALLOWED_ORIGINS says
  const allowed = [...(env.ALLOWED_ORIGINS ?? '*').split(',').map((s) => s.trim()), ...SITE_ORIGINS];
  const ok = allowed.includes('*') || allowed.includes(origin);
  return {
    'access-control-allow-origin': ok ? origin || '*' : allowed[0] ?? '',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, x-admin-key',
    vary: 'origin'
  };
}
const json = (data: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(data), { status, headers: { ...headers, 'content-type': 'application/json' } });

/* Limits for the answer checker are counted in the Worker's memory, not in KV. KV allows one write a second
 * to the same key and (on the free plan) 1,000 writes a day: in a party, several players asking at the same
 * moment collided on the shared counters, the write threw, and every one of them got an error instead of a
 * verdict. Memory counters are per Worker instance, so they are approximate, which is fine for a guard. */
const mem = new Map<string, { n: number; until: number }>();
function memBump(key: string, ttlSec: number): number {
  const now = Date.now();
  const cur = mem.get(key);
  const v = cur && cur.until > now ? { n: cur.n + 1, until: cur.until } : { n: 1, until: now + ttlSec * 1000 };
  mem.set(key, v);
  if (mem.size > 5000) for (const [k, x] of mem) if (x.until <= now) mem.delete(k);
  return v.n;
}

async function bump(env: Env, key: string, ttl: number): Promise<number> {
  // a counter that cannot be read or written never blocks the request
  try {
    const n = Number((await env.VERDICTS.get(key)) ?? '0') + 1;
    await env.VERDICTS.put(key, String(n), { expirationTtl: ttl });
    return n;
  } catch {
    return 0;
  }
}

async function askClaude(env: Env, question: string, answer: string): Promise<Verdict> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  // Sonnet: knows far more niche names (indie bands, new characters) than Haiku, so fewer real answers get turned away
  const response = await client.beta.messages.create({
    model: 'claude-sonnet-5-5',
    max_tokens: 1024,
    // a short judgement: low effort keeps it quick and cheap
    output_config: { effort: 'low' },
    // if the model declines, the API retries on a fallback model inside the same call
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userPrompt(question, answer) }]
  } as Parameters<typeof client.beta.messages.create>[0]);
  if ('stop_reason' in response && response.stop_reason === 'refusal') return { valid: false, name: answer.toLowerCase(), tier: 3 };
  const text = 'content' in response ? response.content.map((b) => (b.type === 'text' ? b.text : '')).join('') : '';
  return parseVerdict(text, answer);
}

/** Every entry on one day's board. Read through a one-minute cache: KV list calls are the scarce thing on the free plan. */
async function dayRows(env: Env, date: string, fresh = false): Promise<(Entry & { pid: string })[]> {
  const cache = (globalThis as unknown as { caches?: { default: Cache } }).caches?.default;
  const ck = new Request(`https://board.cache/${date}`);
  if (cache && !fresh) { const hit = await cache.match(ck); if (hit) return hit.json(); }
  const rows: (Entry & { pid: string })[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.VERDICTS.list({ prefix: `lb:${date}:`, cursor, limit: 1000 });
    for (const k of page.keys) { const m = (k.metadata ?? {}) as { n?: string; d?: number; t?: string }; rows.push({ pid: k.name.split(':')[2], name: m.n ?? '?', depth: Number(m.d) || 0, tiers: m.t ?? '' }); }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  if (cache) await cache.put(ck, new Response(JSON.stringify(rows), { headers: { 'cache-control': 'max-age=60' } }));
  return rows;
}

import { cleanIce } from './logic';
const TURN_TTL = 6 * 3600;
let turnCache: { servers: ReturnType<typeof cleanIce>; until: number; expires: number } | null = null;
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const headers = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const url = new URL(req.url);
    const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';
    const minute = Math.floor(Date.now() / 60000);

    // the game rooms: /rooms/new hands out a free code, /rooms/<CODE> is the room's WebSocket
    if (url.pathname.startsWith('/rooms/')) {
      const r = await handleRooms(req, env as Parameters<typeof handleRooms>[1], headers);
      if (r) return r;
    }

    if (req.method === 'GET' && url.pathname === '/tts') return tts(req, env, url, headers);

    // GET /turn → {iceServers, ttl}: short-lived logins for our own relay, so players on different networks can connect
    if (req.method === 'GET' && url.pathname === '/turn') {
      if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return json({ error: 'relay not set up' }, 404, headers);
      // one login is shared for an hour (kept in memory, no KV writes), so a busy night costs a single call
      if (turnCache && turnCache.until > Date.now()) return json({ iceServers: turnCache.servers, ttl: Math.floor((turnCache.expires - Date.now()) / 1000) }, 200, headers);
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
        method: 'POST',
        headers: { authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'content-type': 'application/json' },
        body: JSON.stringify({ ttl: TURN_TTL })
      });
      if (!r.ok) return json({ error: 'relay error', status: r.status }, 502, headers);
      const servers = cleanIce(await r.json());
      turnCache = { servers, until: Date.now() + 3600_000, expires: Date.now() + TURN_TTL * 1000 };
      return json({ iceServers: servers, ttl: TURN_TTL }, 200, headers);
    }

    // POST /unlock {code} → {ok}: is this an access code for Ascent? At most 5 tries a minute per address.
    if (req.method === 'POST' && url.pathname === '/unlock') {
      if ((await bump(env, `u:${ip}:${minute}`, 120)) > 5) return json({ error: 'slow down' }, 429, headers);
      const b = (await req.json().catch(() => null)) as { code?: unknown } | null;
      return json({ ok: codeOk(typeof b?.code === 'string' ? b.code : '', env.ACCESS_CODES) }, 200, headers);
    }
    // POST /lb/submit {date, pid, name, picks[7]} → {depth, tiers, rank, total}: the Worker scores the answers itself
    if (req.method === 'POST' && url.pathname === '/lb/submit') {
      const sub = readSubmit(await req.json().catch(() => null));
      if (!sub) return json({ error: 'bad request' }, 400, headers);
      const key = boardKey(sub.date, sub.pid);
      let rows = await dayRows(env, sub.date, true);
      const had = rows.find((r) => r.pid === sub.pid);
      let mine: Entry;
      if (had) mine = had; // one entry per player per day: the first run counts
      else {
        const scored = await scoreDay(sub.date, sub.picks, async (id, answer) => { const v = await env.VERDICTS.get(verdictKey(id, answer)); return v ? (JSON.parse(v) as Verdict) : null; });
        mine = { name: sub.name, depth: scored.depth, tiers: scored.tiers.join('') };
        await env.VERDICTS.put(key, '', { expirationTtl: 60 * 60 * 24 * 40, metadata: { n: mine.name, d: mine.depth, t: mine.tiers } });
        rows = [...rows, { ...mine, pid: sub.pid }];
      }
      const board = rankBoard(rows, sub.pid, 0);
      return json({ depth: mine.depth, tiers: mine.tiers, rank: board.me?.rank ?? null, total: board.total }, 200, headers);
    }
    // GET /lb?date=YYYY-MM-DD&pid=… → the day's top 50 and your place;  &week=1 → the seven days ending then, added up
    if (req.method === 'GET' && url.pathname === '/lb') {
      const date = url.searchParams.get('date') ?? '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: 'bad date' }, 400, headers);
      const pid = url.searchParams.get('pid') ?? undefined;
      const rows = url.searchParams.get('week') ? sumWeek(await Promise.all(weekOf(date).map((d) => dayRows(env, d)))) : await dayRows(env, date);
      return json(rankBoard(rows, pid, 50), 200, { ...headers, 'cache-control': 'public, max-age=30' });
    }
    // GET /admin (header x-admin-key) → today's numbers and the answers Claude judged lately
    if (req.method === 'GET' && url.pathname === '/admin') {
      if (!env.ADMIN_KEY || !codeOk(req.headers.get('x-admin-key') ?? '', env.ADMIN_KEY)) {
        // wrong keys are slowed down: five a minute per address
        if ((await bump(env, `a:${ip}:${minute}`, 120)) > 5) return json({ error: 'slow down' }, 429, headers);
        return json({ error: 'locked' }, 403, headers);
      }
      const today = new Date().toISOString().slice(0, 10);
      const yday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const judged: { q: string; a: string; ok: number; t: number; at: number }[] = [];
      let cursor: string | undefined;
      let pages = 0;
      do {
        const page = await env.VERDICTS.list({ prefix: 'v:', cursor, limit: 1000 });
        for (const k of page.keys) { const m = k.metadata as { ok?: number; t?: number; a?: string; q?: string; at?: number } | undefined; if (m?.a) judged.push({ q: m.q ?? k.name.split(':')[1], a: m.a, ok: m.ok ?? 0, t: m.t ?? 0, at: m.at ?? 0 }); }
        cursor = page.list_complete ? undefined : page.cursor;
      } while (cursor && ++pages < 5);
      judged.sort((x, y) => y.at - x.at);
      return json({
        aiToday: Number((await env.VERDICTS.get(dayKey())) ?? '0'),
        aiLimit: Number(env.DAILY_LIMIT ?? '3000'),
        boardToday: (await dayRows(env, today, true)).length,
        boardYesterday: (await dayRows(env, yday)).length,
        accepted: judged.filter((j) => j.ok).slice(0, 300),
        rejected: judged.filter((j) => !j.ok).slice(0, 300)
      }, 200, headers);
    }
    if (req.method !== 'POST' || url.pathname !== '/check') return json({ error: 'not found' }, 404, headers);

    const body = readRequest(await req.json().catch(() => null));
    if (!body) return json({ error: 'bad request' }, 400, headers);
    // Ascent is for code holders only; the Daily is open to everyone
    if (body.mode === 'ascent' && !codeOk(body.code, env.ACCESS_CODES)) return json({ error: 'locked' }, 403, headers);

    // the same word for the same case: answered from the store, no Claude call
    const key = verdictKey(body.promptId, body.answer);
    const cached = await env.VERDICTS.get(key);
    if (cached) return json({ ...JSON.parse(cached), cached: true }, 200, headers);

    // limits: per address per minute, and new verdicts per day for everyone
    // (a party on one Wi-Fi shares an address, so the per-address limits are generous)
    if (memBump(`ip:${ip}:${minute}`, 120) > Math.max(60, Number(env.PER_MINUTE ?? '60'))) return json({ error: 'slow down' }, 429, headers);
    if (memBump(`ipd:${ip}:${dayKey()}`, 60 * 60 * 48) > Math.max(400, Number(env.PER_DAY ?? '400'))) return json({ error: 'daily limit' }, 429, headers);
    if (memBump(`day:${dayKey()}`, 60 * 60 * 48) > Number(env.DAILY_LIMIT ?? '3000')) return json({ error: 'daily limit' }, 429, headers);

    try {
      const verdict = await askClaude(env, body.question, body.answer);
      const ttl = verdictTtl(verdict);
      // keeping the verdict is a bonus: if KV refuses the write, the player still gets the answer
      await env.VERDICTS.put(key, JSON.stringify(verdict), { ...(ttl ? { expirationTtl: ttl } : {}), metadata: { ok: verdict.valid ? 1 : 0, t: verdict.tier, a: body.answer.slice(0, 40), q: body.promptId, at: Date.now() } }).catch(() => {});
      return json(verdict, 200, headers);
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return json({ error: 'busy' }, 503, headers);
      if (e instanceof Anthropic.APIError) return json({ error: `upstream ${e.status}` }, 502, headers);
      return json({ error: 'failed' }, 500, headers);
    }
  }
};
