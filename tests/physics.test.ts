import { describe, expect, it } from 'vitest';
import { makeAthlete, makeStats, CALM, rivalMods } from '../src/sim/athlete.ts';
import { computeLaunch, releaseWindow, slipChance } from '../src/sim/launch.ts';
import { simulate } from '../src/sim/projectile.ts';
import { aiAttempt, eventSetup, flick, scoreFlick } from '../src/sim/scoring.ts';
import { BOOGERS, REGULATION, boogerById } from '../src/data/boogers.ts';
import { TRICKS, TRICK_ATHLETE } from '../src/data/tricks.ts';
import { EVENTS } from '../src/data/events.ts';
import type { Conditions, FlickInput } from '../src/sim/types.ts';
import { skillTable } from '../scripts/simulate.ts';
const A = (v: number) => makeAthlete(makeStats(v)); const I = (o: Partial<FlickInput> = {}): FlickInput => ({ yaw: 0, pitch: 41, tension: 1, release: 0, curl: 0, seed: 4, extraction: .7, t0: 0, ...o });
const go = (v: number, o: Partial<FlickInput> = {}, c: Partial<Conditions> = {}, b = REGULATION) => flick(A(v), b, { ...CALM, ...c }, I(o));
describe('launch', () => {
  it('more tension means more speed', () => { const s = [.3, .5, .7, .9, 1].map(t => go(60, { tension: t }).launch.speed); for (let i = 1; i < s.length; i++) expect(s[i]).toBeGreaterThan(s[i - 1]!); });
  it('angle changes the trajectory', () => { const lo = go(60, { pitch: 20 }).sim, hi = go(60, { pitch: 70 }).sim; expect(hi.apex).toBeGreaterThan(lo.apex * 2); expect(go(60, { pitch: 41 }).sim.official).toBeGreaterThan(Math.max(lo.official, hi.official)); });
  it('perfect timing beats good timing beats bad timing', () => { const w = releaseWindow(A(60), 0); const d = [.05, .9, 2, 4].map(k => go(60, { release: w * k }).launch.speed); for (let i = 1; i < d.length; i++) expect(d[i]).toBeLessThan(d[i - 1]!); });
  it('every attribute has a measurable effect', () => { const base = makeStats(40), up = (k: string) => makeAthlete({ ...base, [k]: 80 }); const b = makeAthlete(base); const sp = (a: typeof b) => computeLaunch(a, REGULATION, I(), CALM).speed; for (const k of ['power', 'technique', 'flexibility']) expect(sp(up(k))).toBeGreaterThan(sp(b)); expect(releaseWindow(up('focus'), .5)).toBeGreaterThan(releaseWindow(b, .5)); expect(slipChance(up('grip'), 1.2)).toBeLessThan(slipChance(b, 1.2)); const t = (a: typeof b) => computeLaunch({ ...a, fatigue: 80 }, REGULATION, I(), CALM).speed; expect(t(up('stamina'))).toBeGreaterThan(t(b)); const dev = (a: typeof b) => { let s = 0; for (let i = 0; i < 300; i++) s += Math.abs(computeLaunch(a, REGULATION, I({ seed: i }), CALM).yaw); return s; }; expect(dev(up('accuracy'))).toBeLessThan(dev(b) * .75); });
  it('overpowering a fragile specimen shatters it', () => { expect(go(95, { tension: 1.2 }, {}, boogerById('dust-bunny')).launch.shattered).toBe(true); expect(go(30, {}, {}, boogerById('dust-bunny')).launch.shattered).toBe(false); });
});
describe('flight', () => {
  it('is repeatable', () => { const a = go(70, { t0: 3 }, { windX: 2, gust: .5 }), b = go(70, { t0: 3 }, { windX: 2, gust: .5 }); expect(b.sim.official).toBe(a.sim.official); expect(Array.from(b.sim.track)).toEqual(Array.from(a.sim.track)); });
  it('wind pushes it', () => { expect(go(70, {}, { windZ: 6 }).sim.official).toBeGreaterThan(go(70, {}, { windZ: -6 }).sim.official + 4); expect(go(70, {}, { windX: 6 }).sim.first![0]).toBeGreaterThan(go(70).sim.first![0] + 1.5); });
  it('side spin curls it', () => { expect(Math.abs(go(70, { curl: 1 }).sim.first![0] - go(70, { curl: -1 }).sim.first![0])).toBeGreaterThan(3); });
  it('specimens behave differently', () => { const wet = go(50, {}, {}, boogerById('wet-one')).sim, sp = go(50, {}, {}, boogerById('spring-loaded')).sim; expect(sp.total - sp.official).toBeGreaterThan(20); expect(wet.total - wet.official).toBeLessThan(sp.total - sp.official); const d = BOOGERS.map(b => go(60, {}, {}, b).sim.official); expect(Math.max(...d) - Math.min(...d)).toBeGreaterThan(8); });
  it('surfaces react differently', () => { const roll = (s: Conditions['surface']) => { const r = go(60, {}, { surface: s }).sim; return r.total - r.official; }; expect(roll('ice')).toBeGreaterThan(roll('track')); expect(roll('track')).toBeGreaterThan(roll('sand')); });
  it('official distance is the first impact, measured from the line', () => { const r = go(60).sim; expect(r.official).toBeCloseTo(Math.hypot(r.first![0], r.first![2]), 6); expect(r.total).toBeGreaterThanOrEqual(r.official); expect(go(60, { yaw: 30 }).sim.legal).toBe(false); });
  it('gravity can be turned down', () => { expect(simulate(go(40).launch, REGULATION, { ...CALM, gravity: .2 }).official).toBeGreaterThan(go(40).sim.official * 2); });
});
describe('balance', () => {
  it('lands in the intended distance bands', () => { const t = Object.fromEntries(skillTable(500).map(r => [r.skill, r])); const within = (s: number, lo: number, hi: number) => { expect(t[s]!.median).toBeGreaterThan(lo); expect(t[s]!.median).toBeLessThan(hi); }; within(8, 10, 20); within(35, 25, 45); within(50, 45, 75); within(80, 75, 105); within(90, 105, 127); expect(t[95]!.max).toBeGreaterThan(127.84); });
  it('the world record is reachable by hand', () => { const a = makeAthlete(makeStats(95), { morale: 75 }); let best = 0; for (let p = 34; p <= 46; p += 2) for (const t of [1, 1.1, 1.2]) for (let s = 1; s < 6; s++) { const f = flick(a, REGULATION, { ...CALM, windZ: 3 }, I({ pitch: p, tension: t, seed: s, extraction: .85 })); if (f.sim.legal) best = Math.max(best, f.sim.official); } expect(best).toBeGreaterThan(127.84); });
  it('rivals produce valid marks in every event', () => { const w = makeAthlete(makeStats(70), { mods: rivalMods(70) }); for (const e of EVENTS) { let sum = 0; for (let i = 0; i < 12; i++) { const m = aiAttempt(e.id, w, REGULATION, CALM, eventSetup(e.id, 80, i, i % 3), i % 3, .5, i + 1); expect(Number.isFinite(m.score)).toBe(true); expect(m.score).toBeGreaterThanOrEqual(0); sum += m.score; } expect(sum, e.id).toBeGreaterThan(0); } });
});
describe('trick shots', () => { it('all fifty are solvable with their stored solution', () => { expect(TRICKS.length).toBe(50); for (const t of TRICKS) { expect(t.sol, t.name).toBeDefined(); const [yaw, pitch, tension, t0] = t.sol!; const setup = { colliders: t.colliders, goals: t.goals }; const ok = [5, 9, 13].some(seed => scoreFlick('trick', flick(TRICK_ATHLETE, REGULATION, { ...CALM, surface: t.surface }, I({ yaw, pitch, tension, t0, seed }), setup), setup, 0).score >= 80); expect(ok, `${t.id} ${t.name}`).toBe(true); } }); });
