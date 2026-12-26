import type { League } from '../data/leagues.ts';
import type { EventId } from '../data/events.ts';
import { eventById } from '../data/events.ts';
import { venueById } from '../data/venues.ts';
import { ATHLETES } from '../data/athletes.ts';
import { BOOGERS, REGULATION, type Booger } from '../data/boogers.ts';
import { makeAthlete, rivalMods, rivalStats, rollConditions } from '../sim/athlete.ts';
import { aiAttempt, eventSetup, type Flick } from '../sim/scoring.ts';
import type { AthleteState, Conditions, Setup } from '../sim/types.ts';
import { Rng, clamp, hash } from '../sim/rng.ts';
import type { Career, Fixture, Pro } from './state.ts';

export const FINAL_CUT = 8;
export interface Mark { score: number; note: string; foul: boolean; flick?: Flick; count?: number }
export interface Entry { pro: Pro | null; name: string; country: string; marks: Mark[]; finals: Mark[] }
export interface MeetInfo { event: EventId; reach: number; seed: number; cond: Conditions & { weather: 'clear' | 'rain' | 'snow' }; pressure: number; setups: Setup[]; venue: string }
export function meetInfo(L: League, f: Fixture): MeetInfo { const cond = rollConditions(venueById(f.venue), f.seed); return { event: f.event, reach: L.reach, seed: f.seed, cond, pressure: L.pressure, setups: [0, 1, 2].map(i => eventSetup(f.event, L.reach, f.seed, i)), venue: f.venue }; }
export function proState(c: Career, p: Pro, r: Rng): AthleteState { const def = ATHLETES.find(a => a.id === p.id) ?? { id: p.id, bias: {} }; const heat = c.rels[p.id]?.heat ?? 0; return makeAthlete(rivalStats(def, p.ability), { fatigue: r.range(0, 22), morale: clamp(55 + r.range(-15, 15) + heat * .1, 0, 100), mods: rivalMods(p.ability) }); }
/** Rivals below national level pick their own specimens, just as Steve does. */
export const proBooger = (L: League, r: Rng): Booger => (L.tier >= 7 ? REGULATION : r.pick(BOOGERS.slice(0, 11)));
export function entrants(c: Career, L: League, f: Fixture, r: Rng, withSteve: boolean): Pro[] {
  const n = L.field - (withSteve ? 1 : 0); const [lo, hi] = L.ability; const ok = c.pros.filter(p => !p.retired && p.ability >= lo - 3 && p.ability <= hi + 3 && (L.tier > 4 || !p.featured) && (L.tier !== 7 && L.tier !== 5 || p.country === 'USA' || p.ability > lo)); const pool = r.shuffle([...ok]); pool.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (L.tier >= 8 ? b.points - a.points : 0)); const feat = pool.filter(p => p.featured).slice(0, L.tier >= 9 ? 10 : L.tier >= 7 ? 6 : 3); const rest = pool.filter(p => !feat.includes(p)); const out = [...feat, ...rest].slice(0, n); if (out.length < n) { const have = new Set(out.map(p => p.id)); const mid = (lo + hi) / 2; out.push(...c.pros.filter(p => !p.retired && !p.featured && !have.has(p.id)).sort((a, b) => Math.abs(a.ability - mid) - Math.abs(b.ability - mid)).slice(0, n - out.length)); } void f; return out;
}
export const total = (ev: EventId, m: Mark[]) => (eventById(ev).agg === 'best' ? m.reduce((a, x) => Math.max(a, x.score), 0) : m.reduce((a, x) => a + x.score, 0));
/** Ties break on second-best mark, then third, then fewer fouls, then who got there first. */
export function compare(ev: EventId, a: Mark[], b: Mark[]): number { const d = total(ev, b) - total(ev, a); if (Math.abs(d) > 1e-9) return d; const sa = a.map(x => x.score).sort((x, y) => y - x), sb = b.map(x => x.score).sort((x, y) => y - x); for (let i = 0; i < Math.max(sa.length, sb.length); i++) { const e = (sb[i] ?? 0) - (sa[i] ?? 0); if (Math.abs(e) > 1e-9) return e; } return a.filter(x => x.foul).length - b.filter(x => x.foul).length; }
export function proMark(c: Career, L: League, info: MeetInfo, p: Pro, attempt: number, round: number, prev: Mark[], tag: string): Mark { const r = new Rng(hash(`${info.seed}|${p.id}|${round}|${attempt}|${tag}`)); const a = proState(c, p, new Rng(hash(p.id + info.seed))); a.fatigue += round * 5 + attempt * 2; const b = info.event === 'trick' ? REGULATION : proBooger(L, r); const m = aiAttempt(info.event, a, b, info.cond, info.setups[Math.min(attempt, 2)]!, attempt, clamp(info.pressure + round * .12), r.int(1, 2 ** 31 - 1), prev.flatMap(x => (x.flick ? [x.flick] : []))); return { score: m.score, note: m.note, foul: m.foul, flick: m.flick, ...(m.count !== undefined && { count: m.count }) }; }
export const attemptsFor = (ev: EventId) => eventById(ev).attempts;
/** A whole meet without the player. Same code path as the televised one. */
export function runField(c: Career, L: League, f: Fixture, field: Pro[], _r: Rng) {
  const info = meetInfo(L, f), n = attemptsFor(f.event); const rows = field.map(pro => { const q: Mark[] = []; for (let i = 0; i < n; i++) q.push(proMark(c, L, info, pro, i, 0, q, 'bg')); return { pro, q, fin: [] as Mark[] }; }); rows.sort((a, b) => compare(f.event, a.q, b.q)); const fin = rows.slice(0, FINAL_CUT); for (const x of fin) for (let i = 0; i < n; i++) x.fin.push(proMark(c, L, info, x.pro, i, 1, x.fin, 'bg')); fin.sort((a, b) => compare(f.event, a.fin, b.fin)); const table = [...fin, ...rows.slice(FINAL_CUT)].map(x => ({ pro: x.pro, score: total(f.event, x.fin.length ? x.fin : x.q), top: Math.max(recordMark(f.event, x.q), x.fin.length ? recordMark(f.event, x.fin) : 0) })); for (const t of table) if (f.event === 'long') t.pro.pb = Math.max(t.pro.pb, t.top); return { table, info };
}
/** What counts as the record mark: a single flick for distance events, a round total for points events. */
export const recordMark = (ev: EventId, m: Mark[]) => total(ev, m);
