// Nightfalls room relay: hands out short-lived Cloudflare TURN logins so players on different networks can connect.
// Settings → Variables and Secrets: TURN_KEY_ID (text) and TURN_KEY_API_TOKEN (secret).
const ORIGINS = ['https://nightfalls.my.id', 'https://www.nightfalls.my.id'];
const TTL = 6 * 3600;
let cache = null;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin') || '';
    const headers = {
      'access-control-allow-origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
      'access-control-allow-methods': 'GET, OPTIONS',
      'content-type': 'application/json',
      'cache-control': 'no-store',
      vary: 'origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const out = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });
    if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return out({ error: 'relay not set up' }, 404);
    if (cache && cache.until > Date.now()) return out({ iceServers: cache.servers, ttl: Math.floor((cache.expires - Date.now()) / 1000) });
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({ ttl: TTL })
    });
    if (!r.ok) return out({ error: 'relay error', status: r.status }, 502);
    const raw = (await r.json()).iceServers;
    const servers = (Array.isArray(raw) ? raw : raw ? [raw] : [])
      .map((s) => ({ ...s, urls: (Array.isArray(s.urls) ? s.urls : [s.urls]).filter((u) => typeof u === 'string' && !/:53(\?|$)/.test(u)) }))
      .filter((s) => s.urls.length);
    cache = { servers, until: Date.now() + 3600e3, expires: Date.now() + TTL * 1000 };
    return out({ iceServers: servers, ttl: TTL });
  }
};
