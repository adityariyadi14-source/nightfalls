import { Component, type ReactNode } from 'react';
import { getPrefs } from '../lib/prefs';

/* ============================================================ when a screen breaks
 * Without this a single error anywhere leaves the whole page black. Instead: say so, and offer the way home
 * or a reload. The error text is shown small so a screenshot tells us what went wrong. */

export class Crash extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error('Nightfalls crashed:', error); }
  render() {
    const e = this.state.error;
    if (!e) return this.props.children;
    const id = getPrefs().lang === 'id';
    const home = () => { location.hash = ''; location.reload(); };
    return (
      <div data-crash className="fixed inset-0 z-[999] flex items-center justify-center bg-[#07060c] p-6 text-center text-white">
        <div className="max-w-sm">
          <div className="text-[40px]">🌙</div>
          <h1 className="mt-2 text-[22px] font-bold">{id ? 'Ups, ada yang rusak' : 'Something broke'}</h1>
          <p className="mt-2 text-[14px] text-white/65">{id ? 'Layar ini error. Progresmu aman.' : 'This screen hit an error. Your progress is safe.'}</p>
          <div className="mt-5 flex justify-center gap-2">
            <button type="button" onClick={home} className="rounded-full bg-white px-5 py-2.5 text-[14px] font-semibold text-black">{id ? 'Ke beranda' : 'Go home'}</button>
            <button type="button" onClick={() => location.reload()} className="rounded-full bg-white/10 px-5 py-2.5 text-[14px] font-semibold">{id ? 'Muat ulang' : 'Reload'}</button>
          </div>
          <p className="mt-5 break-words font-mono text-[10px] text-white/35">{String(e.message).slice(0, 200)}</p>
        </div>
      </div>
    );
  }
}
