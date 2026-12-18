import { prefetchGames } from './lib/prefetch';
import './lib/raf';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { Crash } from './components/Crash';
import './styles.css';
import { initPwa } from './lib/pwa';
import { initPerf } from './lib/perf';
import { settleTones } from './lib/cosmetics';

initPwa();
try { settleTones(); } catch { /* storage unavailable: nothing to settle */ }
initPerf();
prefetchGames();

// Offline support: cache the app shell so local pass-and-play works without a connection.
if (import.meta.env.PROD && import.meta.env.VITE_ARTIFACT !== '1' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Crash>
      <App />
    </Crash>
  </React.StrictMode>
);
