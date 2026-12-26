import { BALANCE as B } from '../data/balance.ts';
import type { EventId } from '../data/events.ts';
import { Rng, clamp, DEG } from './rng.ts';
import type { AthleteState, BoogerProps, Collider, Conditions, FlickInput, Goal, Launch, Setup, SimResult } from './types.ts';
import { computeLaunch } from './launch.ts';
import { simulate } from './projectile.ts';
import { aiInput } from './ai.ts';
import { TRICKS, TRICK_ATHLETE, type Trick } from '../data/tricks.ts';

export interface Flick { input: FlickInput; launch: Launch; sim: SimResult }
export const EMPTY: Setup = { colliders: [], goals: [] };
export function flick(a: AthleteState, b: BoogerProps, c: Conditions, input: FlickInput, setup: Setup = EMPTY, pressure = 0): Flick {
  const launch = computeLaunch(a, b, input, c, pressure);
  return { input, launch, sim: simulate(launch, b, c, setup, input.t0) };
}
/** What stands on the field for an event. `reach` is the level's typical long flick in meters. */
export function eventSetup(ev: EventId, reach: number, seed: number, attempt = 0): Setup {
  const r = new Rng(seed ^ 0x9e37);
  if (ev === 'precision') return { colliders: [], goals: [.42, .6, .78].map((f, i) => ({ type: 'disc', pos: [r.range(-.13, .13) * reach * f, 0, reach * f], r: [3.4, 2.9, 2.4][i]! * (0.62 + reach / 130), rings: 4 }) as Goal) };
  if (ev === 'basketball') return { colliders: [], goals: ([[-.12, .3, 20], [.1, .48, 35], [0, .68, 50]] as const).map(([x, z, pts]) => ({ type: 'bin', pos: [x * reach, 0, z * reach], r: 1.15 + reach / 95, h: 1.7 + reach / 90, pts }) as Goal) };
  if (ev === 'obstacle') {
    const colliders: Collider[] = [], goals: Goal[] = [];
    for (let i = 0; i < 3; i++) { const f = .2 + i * .24; const y = 2.1 + reach * f * 0.84 * (1 - f / 1.02); goals.push({ type: 'hoop', pos: [r.range(-.03, .03) * reach, y, reach * f], r: 1.9 + reach / 55, pts: 12 }); }
    for (let i = 0; i < 2; i++) { const f = .33 + i * .27; const y = 2.1 + reach * f * 0.84 * (1 - f / 1.02); colliders.push({ type: 'box', pos: [0, y, reach * f], size: [2.2 + reach / 60, 1.4 + reach / 60, .7], surface: 'metal', look: 'blimp', move: { axis: [1, 0, 0], amp: 4 + reach / 14, period: r.range(3.4, 5), phase: r.next() } }); }
    return { colliders, goals };
  }
  if (ev === 'trick') { const t = compTricks(seed)[attempt % 3]!; return { colliders: t.colliders, goals: t.goals, stopOnGoal: true }; }
  return EMPTY;
}
/** Three trick shots drawn for a competition; everybody gets the same three. */
export function compTricks(seed: number): Trick[] {
  const r = new Rng(seed ^ 0x7a11); const pool = TRICKS.filter(t => t.sol && t.stars <= 3); return r.shuffle([...pool]).slice(0, 3);
}
export function discScore(g: Goal & { type: 'disc' }, sim: SimResult, gi: number): number {
  const h = sim.goals.find(x => x.index === gi); if (h) return Math.round(50 + 50 * h.accuracy);
  if (!sim.first) return 0; const d = Math.hypot(sim.first[0] - g.pos[0], sim.first[2] - g.pos[2]) - g.r; return Math.max(0, Math.round(42 - d * 4));
}
export interface Scored { score: number; note: string; foul: boolean }
/** Score one flick. `prev` holds earlier flicks in the same event, for consistency judging. */
export function scoreFlick(ev: EventId, f: Flick, setup: Setup, attempt: number, prev: Flick[] = [], partner?: Flick): Scored {
  const s = f.sim, foul = !s.legal || f.launch.shattered;
  switch (ev) {
    case 'long': return { score: foul ? 0 : s.official, note: foul ? 'FOUL' : f.launch.grade, foul };
    case 'high': return { score: f.launch.shattered ? 0 : s.apex, note: `${s.apex.toFixed(1)} m up`, foul: f.launch.shattered };
    case 'precision': { const i = Math.min(attempt, setup.goals.length - 1); const v = discScore(setup.goals[i] as Goal & { type: 'disc' }, s, i); return { score: v, note: v >= 95 ? 'BULLSEYE' : v >= 50 ? 'ON TARGET' : v > 0 ? 'CLOSE' : 'MISS', foul: false }; }
    case 'basketball': {
      const h = s.goals.find(g => setup.goals[g.index]!.type === 'bin'); if (h) { const pts = setup.goals[h.index]!.pts ?? 0; return { score: Math.round(pts * (h.accuracy > .55 ? 1.2 : 1)), note: h.accuracy > .55 ? 'SWISH' : 'IN THE BIN', foul: false }; }
      let best = 0; if (s.first) for (const g of setup.goals) { const d = Math.hypot(s.first[0] - g.pos[0], s.first[2] - g.pos[2]); best = Math.max(best, 9 - d * 2); } return { score: Math.max(0, Math.round(best)), note: best > 0 ? 'RIMMED OUT' : 'MISS', foul: false };
    }
    case 'trick': { const all = setup.goals.every((_, i) => s.goals.some(g => g.index === i)); if (all) { const style = Math.min(20, s.events.filter(e => e.type === 'wall' || e.type === 'bounce').length * 5); return { score: 80 + style, note: 'SOLVED', foul: false }; } const near = nearestApproach(s, setup); return { score: Math.max(0, Math.round(45 - near * 7)) + s.goals.length * 10, note: near < 2 ? 'SO CLOSE' : 'NO', foul: false }; }
    case 'obstacle': { const hoops = s.goals.length; return { score: foul ? 0 : s.official + hoops * 12, note: foul ? 'FOUL' : `${hoops}/3 HOOPS`, foul }; }
    case 'sync': { const p = partner ? partner.sim.official : s.official; const a = Math.abs(f.launch.err) / f.launch.window; const sync = clamp(1.06 - 0.24 * a, .4, 1.05); return { score: foul ? 0 : (s.official + p) / 2 * sync, note: `${Math.round(sync / 1.05 * 100)}% IN SYNC`, foul }; }
    case 'golden': {
      if (foul) return { score: 0, note: 'FOUL', foul };
      const dist = 420 * s.official / B.wr.long!; const dev = s.first ? Math.abs(Math.atan2(s.first[0], s.first[2])) / DEG : 14;
      const acc = 220 * clamp(1 - dev / 7), tech = 200 * clamp((f.launch.mult - .6) / .432);
      const good = prev.filter(p => p.sim.legal); const con = good.length ? 160 * clamp(1 - Math.abs(good[good.length - 1]!.sim.official - s.official) / (0.22 * Math.max(8, s.official))) : 80;
      return { score: Math.round(dist + acc + tech + con), note: `D${dist | 0} A${acc | 0} T${tech | 0} C${con | 0}`, foul };
    }
    case 'rapid': return { score: foul ? 0 : rapidPoints(f), note: '', foul };
  }
}
/** Each rapid flick: up to 10 for the release and up to 6 for clearing the line. */
export const rapidPoints = (f: Flick) => Math.round(clamp((f.launch.mult - .5) / .532) * 10 + (f.sim.legal ? 6 : 0));
export function nearestApproach(s: SimResult, setup: Setup): number {
  let best = 99; const open = setup.goals.filter((_, i) => !s.goals.some(g => g.index === i));
  for (const g of open) { const gy = g.pos[1] + (g.type === 'bin' ? g.h : 0); for (let i = 0; i <= s.steps; i += 3) { const d = Math.hypot(s.track[i * 3]! - g.pos[0], s.track[i * 3 + 1]! - gy, s.track[i * 3 + 2]! - g.pos[2]); if (d < best) best = d; } } return best;
}
/** One complete rival attempt. Same launch model, same flight, same scoring as the player. */
export function aiAttempt(ev: EventId, a: AthleteState, b: BoogerProps, c: Conditions, setup: Setup, attempt: number, pressure: number, seed: number, prev: Flick[] = []): Scored & { flick: Flick; count?: number } {
  if (ev === 'rapid') {
    const r = new Rng(seed); let score = 0, n = 0, last!: Flick; const tired = { ...a, fatigue: a.fatigue };
    const pace = 2.35 - 0.75 * (a.stats.stamina * .5 + a.stats.technique * .5) / 100;
    for (let t = 0; t < 30; t += pace * r.range(.92, 1.1)) { tired.fatigue = Math.min(100, tired.fatigue + 1.6 * (1.2 - a.stats.stamina / 100)); last = flick(tired, b, c, aiInput('long', tired, b, c, setup, 0, pressure, r.int(1, 1e9)), setup, pressure); score += scoreFlick('rapid', last, setup, 0).score; n++; }
    return { score, note: `${n} flicks`, foul: false, flick: last, count: n };
  }
  if (ev === 'trick') {
    const t = TRICKS.find(x => x.colliders === setup.colliders); const r = new Rng(seed); const sol = t?.sol ?? [0, 45, .7, 0]; const touch = 1.05 - (a.stats.accuracy + a.stats.technique + a.stats.focus) / 300;
    const input: FlickInput = { yaw: sol[0] + r.gauss() * 2.6 * touch, pitch: sol[1] + r.gauss() * 3.4 * touch, tension: sol[2] + r.gauss() * .05 * touch, release: r.gauss() * .1 * touch, curl: 0, seed: r.int(1, 1e9), extraction: .7, t0: sol[3] + r.gauss() * .12 * touch };
    const f = flick(TRICK_ATHLETE, b, { ...c, windX: 0, windZ: 0, gust: 0, surface: t?.surface ?? 'track' }, input, setup, 0); return { ...scoreFlick(ev, f, setup, attempt), flick: f };
  }
  const f = flick(a, b, c, aiInput(ev, a, b, c, setup, attempt, pressure, seed), setup, pressure);
  let partner: Flick | undefined; if (ev === 'sync') partner = flick(a, b, c, aiInput(ev, a, b, c, setup, attempt, pressure, seed + 1), setup, pressure);
  return { ...scoreFlick(ev, f, setup, attempt, prev, partner), flick: f };
}
