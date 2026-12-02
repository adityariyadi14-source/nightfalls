// Builds docs/index.html: one standalone page for GitHub Pages / any static host / opening as a file.
// Includes pass-and-play and peer-to-peer private rooms (the host's browser runs the game).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const TMP = 'artifact/.p2p.html';
execSync('node scripts/build-artifact.mjs', { stdio: 'inherit', env: { ...process.env, VITE_P2P: '1', OUT_FILE: TMP } });
const page = fs.readFileSync(TMP, 'utf8');
fs.rmSync(TMP, { force: true });
const split = page.indexOf('<div id="root"></div>');
const head = page.slice(0, split);
const body = page.slice(split);
const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Nightfalls">
${head}</head>
<body>
${body}</body>
</html>
`;
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/index.html', html);
console.log(`docs/index.html ${(html.length / 1024).toFixed(0)} KB`);
