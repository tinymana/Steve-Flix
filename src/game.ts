import type { Stage } from './modes/stage.ts';
import { Cancelled } from './modes/stage.ts';
import type { Career } from './career/state.ts';
import { holdsWR, legacy, worldRank } from './career/state.ts';
import { loadCareer, loadProfile, saveCareer, saveProfile } from './core/save.ts';
import { ACHIEVEMENTS } from './data/achievements.ts';
import { audio } from './core/audio.ts';
import { $, toast } from './ui/dom.ts';
/** Shared game state and screen navigation. */
export const G = { stage: null as unknown as Stage, career: null as Career | null, slot: 0, profile: loadProfile(), running: false };
export const saveAll = () => { const a = saveProfile(G.profile); const b = G.career && G.slot ? saveCareer(G.slot, G.career) : true; if (!a || !b) toast('Could not save', 'Your browser storage is full or blocked.', '⚠️'); };
export function unlock(id: string) { if (G.profile.ach[id]) return; const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return; G.profile.ach[id] = Date.now(); toast(a.name, a.desc, a.icon); audio.play('coin'); saveProfile(G.profile); }
export function checkCareer() { const c = G.career; if (!c) return; if (c.money >= 1e5) unlock('rich'); if (c.gym >= 4) unlock('palace'); if (Object.values(c.stats).some(v => v >= 50)) unlock('stat50'); if (Object.values(c.stats).some(v => v >= 90)) unlock('stat90'); if (worldRank(c) === 1) unlock('number1'); if (c.log.length >= 5) unlock('season5'); if (c.log.length >= 20) unlock('season20'); if (c.injuries) unlock('injury'); void legacy; }
/** Steve Flix access: whoever holds the Long Flick record, in any career or in the World Record Challenge. */
export function flixAccess(): { ok: boolean; via: string } { if (G.career && holdsWR(G.career)) return { ok: true, via: `${G.career.name}, ${G.career.records.long.value.toFixed(2)} m` }; for (let s = 1; s <= 3; s++) { if (G.career && s === G.slot) continue; const c = loadCareer(s).data; if (c && holdsWR(c)) return { ok: true, via: `${c.name}, ${c.records.long.value.toFixed(2)} m` }; } const w = G.profile.bests.wrc ?? 0; return w > 127.84 ? { ok: true, via: `World Record Challenge, ${w.toFixed(2)} m` } : { ok: false, via: '' }; }
type Screen = (arg?: unknown) => HTMLElement | void; const screens = new Map<string, Screen>(); let current = 'menu';
export const screen = (name: string, f: Screen) => { screens.set(name, f); };
export function go(name: string, arg?: unknown) { const ui = $('#ui'); const el = screens.get(name)?.(arg); if (!el) return; const keep = current === name ? ui.querySelector('.scroll')?.scrollTop ?? 0 : 0; if (current === name) el.style.animation = 'none'; ui.replaceChildren(el); if (keep) { const s = ui.querySelector('.scroll'); if (s) s.scrollTop = keep; } current = name; $('#bug').replaceChildren(); }
export const at = () => current; export const clearUI = () => { $('#ui').replaceChildren(); };
export async function veil(f: () => void | Promise<void>) { const v = $('#veil'); v.classList.add('on'); await new Promise(r => setTimeout(r, 190)); try { await f(); } finally { G.stage.e.step(0.016); v.classList.remove('on'); } }
/** Runs a play mode. Leaving mid-way cancels every pending wait and returns to `back`. */
let token = 0;
export async function run(f: () => Promise<void>, back: () => void) { const me = ++token; G.running = true; G.stage.skip = false; clearUI(); try { await f(); } catch (e) { if (!(e instanceof Cancelled)) { console.error(e); toast('Something slipped', 'Back to the menu. Your progress is saved.', '🧼'); } } if (me !== token) return; G.running = false; G.stage.cancelAll(); $('#bug').replaceChildren(); saveAll(); back(); }
export const quit = () => G.stage.cancelAll();
