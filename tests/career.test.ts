import { beforeEach, describe, expect, it } from 'vitest';
import { newCareer, worldRank, athleteOf, legacy, holdsWR, SAVE_VERSION } from '../src/career/state.ts';
import { advanceWeek, applyTraining, buildSeason, canEnter, eligible, goal, refreshOffers, setRecord, signSponsor, trainingGain } from '../src/career/season.ts';
import { compare, entrants, meetInfo, runField } from '../src/career/tournament.ts';
import { exportSave, importSave, loadCareer, saveCareer, useStore, type Store } from '../src/core/save.ts';
import { LEAGUES, SEASON_WEEKS, leagueByTier } from '../src/data/leagues.ts';
import { DRILLS } from '../src/data/training.ts';
import { ATHLETES } from '../src/data/athletes.ts';
import { ACHIEVEMENTS } from '../src/data/achievements.ts';
import { LINES } from '../src/data/commentary.ts';
import { FILMS, ORIGINALS, REELS, PHRASE } from '../src/data/steveflix.ts';
import { cleanSpeed } from '../src/sim/launch.ts';
import { REGULATION } from '../src/data/boogers.ts';
import { Rng } from '../src/sim/rng.ts';
const mk = () => { const c = newCareer('Steve', 'USA', 77); buildSeason(c); return c; };
let m: Map<string, string>; beforeEach(() => { m = new Map(); const s: Store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k) }; useStore(s); });
describe('training', () => {
  it('makes Steve measurably faster', () => { const c = mk(); const a = cleanSpeed(athleteOf(c), REGULATION, 1); const r = new Rng(1); for (let i = 0; i < 6; i++) { c.energy = 100; c.trainedThisWeek = 0; applyTraining(c, DRILLS[0]!, 90, false, r); } c.energy = 100; expect(cleanSpeed(athleteOf(c), REGULATION, 1)).toBeGreaterThan(a + 1.5); });
  it('has diminishing returns, rewards skill, and pays less when simulated', () => { const c = mk(); const lo = trainingGain(c, 'power', 90, 1); expect(trainingGain(c, 'power', 30, 1)).toBeLessThan(lo); expect(trainingGain(c, 'power', 90, 1, true)).toBeLessThan(lo); c.stats.power = 85; expect(trainingGain(c, 'power', 90, 1)).toBeLessThan(lo * .4); });
});
describe('seasons', () => {
  it('every league stages meets and the Olympics come every fourth year', () => { const c = mk(); for (const L of LEAGUES.slice(0, 9)) expect(c.fixtures.some(f => f.tier === L.tier), L.name).toBe(true); expect(c.fixtures.some(f => f.tier === 10)).toBe(false); c.season = 4; buildSeason(c); expect(c.fixtures.filter(f => f.tier === 10).length).toBe(5); });
  it('gates leagues by results', () => { const c = mk(); expect(eligible(c, leagueByTier(1)).ok).toBe(true); expect(eligible(c, leagueByTier(5)).ok).toBe(false); c.pbs.long = 45; c.rep = 90; expect(eligible(c, leagueByTier(5)).ok).toBe(true); });
  it('never advances by itself, and a year lasts twenty weeks', () => { const c = mk(); const f = c.fixtures.find(x => canEnter(c, x).ok)!; expect(f).toBeDefined(); expect(c.week).toBe(1); for (let i = 0; i < SEASON_WEEKS; i++) advanceWeek(c); expect([c.season, c.week, c.age]).toEqual([2, 1, 19]); expect(c.log.length).toBe(1); });
  it('meets are repeatable and properly ordered', () => { const c = mk(); const f = c.fixtures.find(x => x.tier === 9)!; const run = () => { const L = leagueByTier(9); return runField(c, L, f, entrants(c, L, f, new Rng(5), false), new Rng(1)).table.map(t => `${t.pro.id}:${t.score.toFixed(3)}`); }; const a = run(); expect(run()).toEqual(a); expect(a.length).toBe(24); expect(meetInfo(leagueByTier(9), f).setups.length).toBe(3); });
  it('breaks ties on the next best mark', () => { const k = (...s: number[]) => s.map(score => ({ score, note: '', foul: score === 0 })); expect(compare('long', k(50, 40, 0), k(50, 30, 0))).toBeLessThan(0); expect(compare('long', k(49, 48, 48), k(50, 0, 0))).toBeGreaterThan(0); });
  it('survives twenty seasons', () => { const c = mk(); for (let i = 0; i < SEASON_WEEKS * 20; i++) advanceWeek(c); expect(c.season).toBe(21); expect(c.pros.filter(p => !p.retired).length).toBeGreaterThan(100); expect(worldRank(c)).toBeGreaterThan(0); expect(legacy(c)).toBeGreaterThan(0); }, 120000);
});
describe('sponsors and the prize', () => {
  it('pays out when goals are met', () => { const c = mk(); c.rep = 10; refreshOffers(c, new Rng(1)); expect(signSponsor(c, 'tissue')).toBe(true); const b = c.money; expect(goal(c, 'perfects', 3)).toEqual(['The Tissue Company']); expect(c.money).toBe(b + 120); });
  it('a career record belongs to whoever holds it in that career', () => { const c = mk(); expect(holdsWR(c)).toBe(false); setRecord(c, 'long', 130, 'steve', 'Steve'); expect(holdsWR(c)).toBe(true); setRecord(c, 'long', 131, 'ivan', 'Ivan Flickov'); expect(holdsWR(c)).toBe(false); });
  it('is only ever called by its full name', () => { const all = [...LINES.map(l => l.text), ...ATHLETES.map(a => a.bio)].filter(t => t.includes('Steve Flix')); expect(all.length).toBeGreaterThan(3); for (const t of all) for (const x of t.split('Steve Flix').slice(1)) expect(x.startsWith(PHRASE.slice(10)) || x.startsWith(', Chuck?'), t).toBe(true); for (const f of [...FILMS, ...ORIGINALS]) expect(REELS[f.title], f.title).toBeDefined(); });
});
describe('saves', () => {
  it('round-trips, exports and imports', () => { const c = mk(); c.money = 1234; saveCareer(1, c); expect(loadCareer(1).data!.money).toBe(1234); expect(importSave(exportSave(c))!.money).toBe(1234); expect(importSave('STEVEFLIX1.rubbish')).toBeNull(); expect(importSave('hello')).toBeNull(); });
  it('recovers from a corrupted save', () => { const c = mk(); c.money = 1; saveCareer(1, c); c.money = 2; saveCareer(1, c); m.set('steveflix.career.1', '{"c":"x","d":"{bro'); const r = loadCareer(1); expect(r.recovered).toBe(true); expect(r.data!.money).toBe(1); });
  it('migrates old versions forward', () => { const c = mk() as unknown as Record<string, unknown>; c.v = 1; delete c.flixSince; delete c.rels; delete (c.stats as Record<string, unknown>).luck; saveCareer(2, c as never); const d = loadCareer(2).data!; expect(d.v).toBe(SAVE_VERSION); expect(d.rels).toEqual({}); expect(d.flixSince).toBeNull(); expect(d.stats.luck).toBe(10); });
  it('keeps three slots apart', () => { for (const s of [1, 2, 3]) { const c = mk(); c.money = s; saveCareer(s, c); } expect([1, 2, 3].map(s => loadCareer(s).data!.money)).toEqual([1, 2, 3]); });
});
describe('content', () => { it('meets the brief', () => { expect(ATHLETES.length).toBeGreaterThanOrEqual(50); expect(new Set(ATHLETES.map(a => a.id)).size).toBe(ATHLETES.length); expect(LINES.length).toBeGreaterThanOrEqual(200); expect(new Set(LINES.map(l => l.id)).size).toBe(LINES.length); expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(50); expect(DRILLS.length).toBe(10); }); });
