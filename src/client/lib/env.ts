/** The artifact build is a static, server-less page: online rooms are unavailable there. */
export const ARTIFACT_BUILD = import.meta.env.VITE_ARTIFACT === '1';
/**
 * server:   full build served by the Node game server (rooms, matchmaking, accounts, history)
 * p2p:      single-file build; the host's browser runs the room, others join peer-to-peer
 * artifact: single-file build for sandboxes without WebRTC; pass-and-play only
 */
export const BUILD_MODE: 'server' | 'p2p' | 'artifact' = !ARTIFACT_BUILD ? 'server' : import.meta.env.VITE_P2P === '1' ? 'p2p' : 'artifact';
export const SERVER_AVAILABLE = BUILD_MODE === 'server';
export const P2P_MODE = BUILD_MODE === 'p2p';
/** Private rooms across devices (server or peer-to-peer). */
export const ROOMS_AVAILABLE = BUILD_MODE !== 'artifact';
/** @deprecated use ROOMS_AVAILABLE or SERVER_AVAILABLE */
export const ONLINE_AVAILABLE = ROOMS_AVAILABLE;

/** Storage that never throws (private windows and sandboxed frames can block it). */
export const safeStorage = {
  get(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch { /* ignore */ }
  },
  remove(key: string) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
  clear() {
    try { localStorage.clear(); } catch { /* ignore */ }
  }
};
