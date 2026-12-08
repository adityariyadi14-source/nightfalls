/** Deep Cover answer checker (Cloudflare Worker, see worker/README.md). Empty = off: the game only uses its own lists. */
export const DEEPCOVER_API = 'https://nightfalls-deepcover.adityariyadi14.workers.dev';
/** Room relay (a tiny Cloudflare Worker, worker/turn/index.js): short-lived TURN logins. Empty = public relays only. */
export const TURN_API = 'https://nightfalls-turn.adityariyadi14.workers.dev';
