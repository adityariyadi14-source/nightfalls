// A stand-in for the Cloudflare Worker's leaderboard, for end-to-end tests: same scoring code, an in-memory store.
import http from 'node:http';
import { boardKey, rankBoard, readSubmit, scoreDay, sumWeek, weekOf } from '../worker/src/board';
import type { Entry } from '../worker/src/board';
const store = new Map<string, Entry>();
const rows = (date: string) => [...store.entries()].filter(([k]) => k.startsWith(`lb:${date}:`)).map(([k, v]) => ({ ...v, pid: k.split(':')[2] }));
const port = Number(process.argv[2] ?? 9051);
http.createServer(async (req, res) => {
  const h = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'content-type': 'application/json' };
  if (req.method === 'OPTIONS') { res.writeHead(204, h); res.end(); return; }
  const url = new URL(req.url ?? '/', 'http://x');
  let body = '';
  for await (const c of req) body += c;
  const send = (code: number, data: unknown) => { res.writeHead(code, h); res.end(JSON.stringify(data)); };
  if (req.method === 'POST' && url.pathname === '/lb/submit') {
    const sub = readSubmit(JSON.parse(body || 'null'));
    if (!sub) return send(400, { error: 'bad request' });
    const key = boardKey(sub.date, sub.pid);
    if (!store.has(key)) { const s = await scoreDay(sub.date, sub.picks, async () => null); store.set(key, { name: sub.name, depth: s.depth, tiers: s.tiers.join('') }); }
    const b = rankBoard(rows(sub.date), sub.pid, 0);
    const m = store.get(key)!;
    return send(200, { depth: m.depth, tiers: m.tiers, rank: b.me?.rank ?? null, total: b.total });
  }
  if (req.method === 'GET' && url.pathname === '/lb') {
    const date = url.searchParams.get('date') ?? '';
    const pid = url.searchParams.get('pid') ?? undefined;
    const r = url.searchParams.get('week') ? sumWeek(weekOf(date).map(rows)) : rows(date);
    return send(200, rankBoard(r, pid, 50));
  }
  if (req.method === 'POST' && url.pathname === '/check') return send(200, { valid: false });
  send(404, { error: 'not found' });
}).listen(port, () => console.log('mock worker on', port));
