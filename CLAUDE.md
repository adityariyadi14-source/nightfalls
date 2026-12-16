# Nightfalls — project notes

A single-page web game collection (Mafia, Undercover, Cold Case, Sketch Artist, Deep Cover, Case of the Day) played at **nightfalls.my.id**. The owner speaks Indonesian: reply in Indonesian, keep UI strings in
English in code and add the Indonesian text to `src/client/lib/i18n-id.ts`.

## Repositories
- **this repo (`nightfalls`)**: the source code. Public, so never commit secrets or the admin answer sheet.
- **`nightfallz`**: the live site (GitHub Pages, CNAME nightfalls.my.id). It holds the built `index.html` (plus `nf-*.js` game
  files and `chunks.txt` only if built with SPLIT), `CNAME` and the narrator/Luna recordings in `voice/<lang>/<line>.mp3`. Deploy =
  `npm run build:pages` then `scripts/deploy-pages.sh <X.Y>` (copies `docs/index.html`, any `docs/nf-*.js` and `pages-static/`
  (manifest, service worker `sw.js`, app icons), keeps the previous release's game files one more release, commits, pushes).

## Stack
Vite + React 18 + TypeScript + Tailwind + framer-motion. The site is one self-contained `index.html` with every game in
it (the owner prefers one download up front to a loading screen when a game opens). Screens are still `lazy()` in
`App.tsx` and the P2P host loads the room code through `loadRoomCode` (`p2p.ts`), so `SPLIT=1 npm run build:pages`
can build a small page plus `nf-*.js` game files instead (then deploy those files too, see `scripts/deploy-pages.sh`).
Rooms run on the room server: the Worker's Durable Objects (`worker/src/rooms.ts`, one object per room code, named by
the code) run the authoritative `Room` (`server/room.ts`); clients connect with a WebSocket to `/rooms/<CODE>`
(`src/client/online/serverRoom.ts`), and `/rooms/new` hands out a free code. When the server cannot be reached, rooms
fall back to peer-to-peer (PeerJS: the host's browser runs the `Room`, `src/client/online/p2p.ts`), and a code the server
does not know is tried as a peer room. `server/hub.ts` holds what both share (cleaning input, save/restore, actions).
The optional Node server (`server/index.ts`) still exists. Engines are pure TypeScript under `src/engine` (Mafia), `src/undercover`,
`src/coldcase`, `src/sketch`, `src/cases`, `src/deepcover`.

## Commands
- `npm install` (and `cd worker && npm install` for the Worker)
- `npx tsc --noEmit -p .` — typecheck
- `npx vitest run` — unit tests (engines, Worker logic)
- `npm run build:pages` — builds `docs/index.html` (the site); `npm run build:artifact` — the preview build
- e2e (Playwright, headless Chromium): `node scripts/<name>.mjs` (`e2e` serves `dist/`, so run `npm run build` first; the rest serve `docs/index.html` (and any `docs/nf-*.js`) over http) — `smoke`, `ui-e2e`, `e2e` (Mafia), `practice-e2e`,
  `server-e2e` (rooms on the room server: starts `wrangler dev` itself; the host leaves mid-game and nobody reconnects),
  `p2p-e2e`, `gm-e2e` (host as game master), `uc-e2e`, `cc-e2e`, `sk-e2e`, `cases-e2e`,
  `deepcover-e2e`, `dc-room-e2e`, `cloud-e2e` (two devices on a fake Firebase: account switch, sign-out, spending, console edits), `friends-e2e` (two phones: add friends, presence, invite and join), `social-e2e` (friends through a fake Firebase with the rules acted out: add offline, requests, likes), `spectate-e2e` (a latecomer watches a running Mafia game), `profile-e2e` (tap a player in a room: profile, flex skins, like, follow, (+) friend). Room scripts play peer-to-peer by default; set `ROOM_SERVER=http://127.0.0.1:8790` (with
  `cd worker && npx wrangler dev --local --port 8790` running) to play them on the room server instead. Run them one at a time (fixed ports); a failed run can leave
  `scripts/mock-worker.ts` holding port 9051 (`pkill -f mock-worker.ts`).
- Bump `GAME_VERSION` in `src/shared/protocol.ts` for every release (host and guests must match). Players see it as `VERSION_LABEL`: 149 shows as 14.9.
- Ship only when typecheck, unit tests and the relevant e2e suites pass.

## The Worker (`worker/`, Cloudflare)
The game rooms (Durable Object `RoomObject`, binding `ROOMS`, SQLite-backed so it runs on the Free plan), the Deep Cover AI answer checker (Claude), access codes for Ascent, the leaderboard, the admin dashboard and the
ElevenLabs voice fallback. It deploys itself from GitHub on every push (Cloudflare Workers Builds: root `worker`,
`npx wrangler deploy`); `npx wrangler deploy --dry-run --outdir <dir>` checks the bundle. Secrets live only as Worker secrets:
`ANTHROPIC_API_KEY`, `ACCESS_CODES`, `ADMIN_KEY`, `ELEVENLABS_API_KEY`. Never put keys or codes in code, config or chat.

## Things to know
- Two looks: `prefs.look` = `classic` (default; noir pages, `Landing.tsx`, `ProfileClassic.tsx`, classic WISH and
  Deep Cover hub) or `modern` (iOS-style `Home.tsx` etc.). The intro differs per look (`components/Intro.tsx`).
- Mafia settings: `playMode` classic/task/realistic, `roleSet` important/nocitizen/random, `moveCards` (special
  moves dealt as cards from night 2), `gmHost` (host runs the game without a role; `GmScreen.tsx`). `trial` (a guilty / innocent vote after the nomination) is off
  by default (it made each day long); hosts turn it on under Game settings → Rules. `smoke` and `e2e` turn it on to test it. New settings
  keys must also be allowed in `sanitizeSettings` in `server/room.ts`.
- Mafia online rooms play a tutorial video before the cards (`game/TutorialVideo.tsx`, room flag `tutorial`,
  message `{ t: 'tutorial' }`, setting `tutorialVideo` in Game settings, on unless turned off). It plays on every
  player's screen; the host's Skip (or its end) deals the cards, a guest who skips sees `TutorialWait`. Upright phones
  get their own layout (chapter above, subtitles below). The narration `tut_1`..`tut_10` (`src/shared/voice.ts`) is
  recorded in Indonesian only, so voice and subtitles stay Indonesian in English too. e2e scripts click `[data-skip-tutorial]`.
- Secret moves are optional night prompts (`getNightPrompts`), resolved in `resolveNight`; each role has its own unique
  move with a cost ("Cost:" in the note splits buff and cost on the card). With `moveCards` they are dealt as cards; playing
  one opens `MoveScreen` (full-screen card) in `NightScreen.tsx`.
- WISH frame rotation (`lib/cosmetics.ts` BANNERS): limited frame banners have `startsAt`/`endsAt` (midnight Jakarta, `WIB()`)
  and a `track`: `fortnight` (2-week, three Mythicals, no pick: a won 50/50 is one of them at random) or `triweek` (21-day,
  1–2 grander Mythicals, the player picks). Details show only the Mythicals and Legendaries and count the rest. Every pull is
  logged in `prefs.wishLog` (wish history, synced). Event tiers for skins from an event's shop, calendar or gift (never from a wish, never back, not counted in
  achievements, `countedOwned()`): `special` in place of Epic, `eternal` for Legendary, `celestial` for Mythical. Use them for
  the Lantern Festival shop too; its wish banner keeps the normal rarities.
  Frame art lives in `components/*Frames.tsx`, drawn by `MythicArt.tsx`.
- Minigames (`components/Minigames.tsx`) should stay easy; every task offers "skip" after 20 s (`TaskShell`).
- Voice lines are fixed (`src/shared/voice.ts`); recordings on the site come first, then the Worker.
- Installable app (`src/client/lib/pwa.ts`): the service worker in `pages-static/sw.js` shows the daily reminder on Chrome's
  periodic background sync; the app writes what it should say to the `nf-state` cache. Headless Chromium never shows
  notifications, so test the message by stubbing `showNotification` in the worker.
