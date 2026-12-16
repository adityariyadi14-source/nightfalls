// Builds the server-less "pass & play" edition as ONE self-contained HTML file for claude.ai artifacts.
// Output: artifact/nightfall.html (no <html>/<head>/<body>: the artifact host wraps the page).
import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.env.OUT_FILE ? 'artifact/.build-alt' : 'artifact/.build');
process.env.VITE_ARTIFACT = '1';
// SPLIT (the site): games load as separate files next to the page (nf-*.js, same folder, so the page's inline
// module and the chunks resolve each other's paths alike); otherwise everything is inlined into one file.
const SPLIT = !!process.env.SPLIT;
await build({ base: './', logLevel: 'warn', build: { outDir, emptyOutDir: true, assetsInlineLimit: 100_000_000, modulePreload: false, cssCodeSplit: false, chunkSizeWarningLimit: 4000,
  ...(SPLIT ? { assetsDir: '', rollupOptions: { output: { chunkFileNames: 'nf-[name]-[hash].js', entryFileNames: 'nf-[name]-[hash].js' } } } : { rollupOptions: { output: { inlineDynamicImports: true } } }),
  ...(process.env.NOMIN ? { minify: false } : {}) } });

const html = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
const jsFile = html.match(/<script type="module" crossorigin src="\.\/((?:assets\/)?[^"]+\.js)"><\/script>/)[1];
const cssFile = html.match(/<link rel="stylesheet" crossorigin href="\.\/((?:assets\/)?[^"]+\.css)">/)[1];
// the chunks the page loads later go next to it
const CHUNKS_TO = process.env.CHUNKS_TO;
if (SPLIT && CHUNKS_TO) {
  fs.mkdirSync(CHUNKS_TO, { recursive: true });
  for (const f of fs.readdirSync(CHUNKS_TO)) if (/^nf-.*\.js$/.test(f)) fs.rmSync(path.join(CHUNKS_TO, f));
  for (const f of fs.readdirSync(outDir)) if (/^nf-.*\.js$/.test(f)) fs.copyFileSync(path.join(outDir, f), path.join(CHUNKS_TO, f));
}
const js = fs.readFileSync(path.join(outDir, jsFile), 'utf8').replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync(path.join(outDir, cssFile), 'utf8').replace(/<\/style/gi, '<\\/style');

const page = `<title>Nightfall</title>
<meta name="theme-color" content="#060607">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=JetBrains+Mono:wght@400;500;700;800&display=swap">
<style>
/* Single deliberate dark look: a surveillance terminal, blood-red signal. */
:root { color-scheme: dark; }
html, body { height: 100%; }
body { background: #060607; color: #e8e2d8; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; } }
${css}
</style>
<div id="root"></div>
${SPLIT ? `<script type="module" crossorigin src="./${jsFile}"></script>` : `<script type="module">
${js}
</script>`}
`;
const OUT = process.env.OUT_FILE || 'artifact/nightfall.html';
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, page);
fs.rmSync(outDir, { recursive: true, force: true });
console.log(`${OUT} ${(page.length / 1024).toFixed(0)} KB`);
