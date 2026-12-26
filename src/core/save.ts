import { SAVE_VERSION, freshRecords, type Career, type ReplayRec } from '../career/state.ts';
import { makeStats } from '../sim/athlete.ts';
/** Local saves: three career slots with a rolling backup each, plus one shared profile. */
export interface HallEntry { name: string; country: string; seasons: number; legacy: number; gold: number; olyGold: number; wins: number; wrs: number; pb: number; earned: number; titles: string[]; year: number; look: Career['look']; epitaph: string }
export interface Profile { v: number; ach: Record<string, number>; dex: Record<string, { found: number; first: number; best: number; bestTotal: number }>; tricks: Record<number, number>; bests: Record<string, number>; daily: Record<string, { score: number; tries: number }>; hall: HallEntry[]; replays: ReplayRec[]; streak: number; stats: Record<string, number>; pending: unknown[]; device: string; watched: boolean; crown?: { name: string; country: string; score: number; mine: boolean }; told?: boolean; claimed?: boolean }
export const freshProfile = (): Profile => ({ v: 1, ach: {}, dex: {}, tricks: {}, bests: {}, daily: {}, hall: [], replays: [], streak: 0, stats: {}, pending: [], device: Math.random().toString(36).slice(2) + Date.now().toString(36), watched: false });
export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
const mem = new Map<string, string>(); const memStore: Store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: k => void mem.delete(k) };
let store: Store = memStore; try { localStorage.setItem('steveflix.t', '1'); localStorage.removeItem('steveflix.t'); store = localStorage; } catch { /* private mode: play on, saves last until the tab closes */ }
export const useStore = (s: Store) => { store = s; }; export const persistent = () => store !== memStore;
const K = (s: number) => `steveflix.career.${s}`, P = 'steveflix.profile';
export function checksum(s: string): string { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
const wrap = (o: unknown) => { const d = JSON.stringify(o); return JSON.stringify({ c: checksum(d), d }); };
function unwrap<T>(raw: string | null): T | null { if (!raw) return null; try { const { c, d } = JSON.parse(raw) as { c: string; d: string }; if (checksum(d) !== c) return null; return JSON.parse(d) as T; } catch { return null; } }
function put(k: string, o: unknown): boolean { try { const old = store.getItem(k); if (old && unwrap(old)) store.setItem(`${k}.bak`, old); store.setItem(k, wrap(o)); return true; } catch { try { store.removeItem(`${k}.bak`); store.setItem(k, wrap(o)); return true; } catch { return false; } } }
function get<T>(k: string): { data: T | null; recovered: boolean } { const a = unwrap<T>(store.getItem(k)); if (a) return { data: a, recovered: false }; const b = unwrap<T>(store.getItem(`${k}.bak`)); return { data: b, recovered: !!b }; }
/** Each step upgrades one version, so old saves always walk forward. */
const STEPS: Record<number, (c: Record<string, unknown>) => void> = {
  1: c => { c.records ??= freshRecords(); c.recordLog ??= []; c.rels ??= {}; }, 2: c => { c.flixSince ??= null; c.flixLost ??= 0; c.wear ??= 0; c.drills ??= {}; c.bestTier ??= 1; },
};
export function migrate(c: Career): Career { const o = c as unknown as Record<string, unknown>; let v = (o.v as number) ?? 1; while (v < SAVE_VERSION) { STEPS[v]?.(o); v++; } o.v = SAVE_VERSION; const st = c.stats as unknown as Record<string, number>; const base = makeStats(10) as unknown as Record<string, number>; for (const k in base) if (!Number.isFinite(st[k])) st[k] = base[k]!; return c; }
export const saveCareer = (slot: number, c: Career) => put(K(slot), c);
export function loadCareer(slot: number): { data: Career | null; recovered: boolean } { const r = get<Career>(K(slot)); return { data: r.data ? migrate(r.data) : null, recovered: r.recovered }; }
export const deleteCareer = (slot: number) => { store.removeItem(K(slot)); store.removeItem(`${K(slot)}.bak`); };
export const slotRaw = (slot: number) => store.getItem(K(slot)) !== null;
export function loadProfile(): Profile { const p = get<Profile>(P).data; return { ...freshProfile(), ...(p ?? {}) }; }
export const saveProfile = (p: Profile) => { p.replays = p.replays.slice(0, 30); return put(P, p); };
export const exportSave = (c: Career) => `STEVEFLIX1.${btoa(unescape(encodeURIComponent(wrap(c))))}`;
export function importSave(txt: string): Career | null { try { const t = txt.trim(); if (!t.startsWith('STEVEFLIX1.')) return null; const c = unwrap<Career>(decodeURIComponent(escape(atob(t.slice(11))))); return c && c.stats && Array.isArray(c.pros) ? migrate(c) : null; } catch { return null; } }
