// Builds docs/index.html: one standalone page for GitHub Pages / any static host / opening as a file.
// Includes pass-and-play and peer-to-peer private rooms (the host's browser runs the game).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const TMP = 'artifact/.p2p.html';
// One file with every game in it (the owner prefers one download up front to a wait when a game opens).
// SPLIT=1 builds the split version instead: a small page plus nf-*.js game files loaded when first opened.
if (!process.env.SPLIT) for (const f of fs.existsSync('docs') ? fs.readdirSync('docs') : []) if (/^nf-.*\.js$/.test(f)) fs.rmSync('docs/' + f);
execSync('node scripts/build-artifact.mjs', { stdio: 'inherit', env: { ...process.env, VITE_P2P: '1', OUT_FILE: TMP, ...(process.env.SPLIT ? { SPLIT: '1', CHUNKS_TO: 'docs' } : {}) } });
const page = fs.readFileSync(TMP, 'utf8');
fs.rmSync(TMP, { force: true });
const split = page.indexOf('<div id="root"></div>');
const head = page.slice(0, split);
const body = page.slice(split);
// the game files, so the page can fetch them quietly once it has settled (src/client/lib/prefetch.ts)
const files = fs.readdirSync('docs').filter((f) => /^nf-.*\.js$/.test(f) && !page.includes(`src="./${f}"`));
const list = `<script>window.__nfFiles=${JSON.stringify(files)}</script>\n`;
const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Nightfalls">
${list}${head}</head>
<body>
${body}</body>
</html>
`;
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/index.html', html);
const chunks = fs.readdirSync('docs').filter((f) => /^nf-.*\.js$/.test(f));
console.log(`docs/index.html ${(html.length / 1024).toFixed(0)} KB + ${chunks.length} game files (${(chunks.reduce((n, f) => n + fs.statSync('docs/' + f).size, 0) / 1024).toFixed(0)} KB, loaded when needed)`);
