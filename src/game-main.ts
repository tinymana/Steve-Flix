import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/barlow-condensed/latin-700-italic.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-700.css';
import './ui/style.css';
import { Engine } from './gfx/engine.ts';
import { Stage } from './modes/stage.ts';
import { G, at, go, saveAll } from './game.ts';
import { audio } from './core/audio.ts';
import { booth } from './core/booth.ts';
import { settings } from './core/settings.ts';
import { checkCrown } from './modes/crown.ts';
import { $, toast } from './ui/dom.ts';
import { applySettings } from './ui/screens.ts';
import './ui/career.ts';
import { STEVE_LOOK } from './data/athletes.ts';

async function boot() {
  const bar = $('#boot .bar i'); const step = (n: number) => { bar.style.width = `${n}%`; return new Promise(r => setTimeout(r, 16)); }; await step(20); try { await Promise.race([Promise.all([document.fonts.load('italic 800 20px "Barlow Condensed"'), document.fonts.load('500 16px Barlow')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* system fonts will do */ }
  await step(45); let e: Engine; try { e = new Engine($('#app')); } catch { $('#boot .ft').textContent = 'Steve needs WebGL and this browser has it switched off. Try the latest Chrome, Safari, Edge or Firefox.'; return; } e.quality = settings.quality; e.resize(); G.stage = new Stage(e); applySettings(); booth.mount($('#booth')); await step(70); G.stage.setMenu('bathroom', { ...STEVE_LOOK }); await step(90); e.step(0.016); go('menu'); e.start(); await step(100);
  const b = $('#boot'); b.style.opacity = '0'; setTimeout(() => b.remove(), 420); const first = () => { audio.unlock(); applySettings(); }; addEventListener('pointerdown', first); addEventListener('keydown', first); addEventListener('touchend', first, { passive: true });
  let wide = innerWidth / innerHeight > 1.15; addEventListener('resize', () => { const w = innerWidth / innerHeight > 1.15; if (w !== wide) { wide = w; if (at() === 'menu' && !G.running) go('menu'); } }); document.addEventListener('visibilitychange', () => { if (document.hidden) saveAll(); }); addEventListener('pagehide', () => saveAll()); addEventListener('online', () => void checkCrown(true)); void checkCrown(true); document.addEventListener('visibilitychange', () => { if (!document.hidden) void checkCrown(); });
  // iOS pinches and double-taps would otherwise zoom the game mid-pull
  document.addEventListener('gesturestart', ev => ev.preventDefault()); document.addEventListener('dblclick', ev => ev.preventDefault()); document.addEventListener('touchmove', ev => { if (!(ev.target as HTMLElement).closest('.scroll,.list,.reel,.segx,.sheet,.tabs,textarea,input,[style*="overflow"]')) ev.preventDefault(); }, { passive: false });
  addEventListener('unhandledrejection', ev => { if ((ev.reason as Error)?.constructor?.name === 'Cancelled') ev.preventDefault(); }); (window as unknown as { STEVE: unknown }).STEVE = { G, go, audio }; void toast;
}
void boot();
