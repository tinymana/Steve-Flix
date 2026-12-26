import { BALANCE as B } from '../data/balance.ts';
import { REGULATION, boogerById } from '../data/boogers.ts';
import { venueById } from '../data/venues.ts';
import type { EventId } from '../data/events.ts';
import { makeAthlete, makeStats, rollConditions } from './athlete.ts';
import { pitchRange } from './launch.ts';
import { Rng, hash } from './rng.ts';
import { eventSetup, flick, rapidPoints, scoreFlick, type Flick } from './scoring.ts';
import { STAT_KEYS, type AthleteState, type Conditions, type FlickInput } from './types.ts';
/** Rules for scores that go on the global boards. The game and the server both import this file. */
export const DREAM = makeAthlete(makeStats(k => (k === 'luck' ? 40 : 95)), { morale: 75 });
export const LEGEND = makeAthlete(makeStats(90), { morale: 70 });
export const DAILY_ATHLETE = makeAthlete(makeStats(70), { morale: 70 });
export function dailySpec(day: string) { const r = new Rng(hash(`steveflix-daily-${day}`)); const venue = r.pick(['backyard', 'playground', 'park', 'fair', 'college', 'beach', 'rooftop', 'arena', 'snow', 'tropical', 'olympic']); const booger = r.pick(['classic', 'crusty', 'little-green', 'morning-special', 'double-decker', 'spring-loaded', 'rubber-band', 'aero-avocado', 'speed-demon', 'green-giant', 'perfect-sphere', 'emerald-meteor', 'slingshot-special']); const event = r.pick(['long', 'long', 'precision', 'obstacle', 'high', 'golden'] as const); const seed = r.int(1, 1e9); return { day, venue, booger, event, seed, cond: rollConditions(venueById(venue), seed), athlete: DAILY_ATHLETE, reach: 78 }; }
export interface RankedAttempt { event: string; input: FlickInput; athlete: AthleteState; cond: Conditions; booger: string; setupSeed: number; reach: number; attempt: number; pressure: number; career?: boolean }
export type Verdict = { ok: true; score: number } | { ok: false; why: string };
const num = (x: unknown, lo: number, hi: number) => typeof x === 'number' && Number.isFinite(x) && x >= lo - 1e-9 && x <= hi + 1e-9;
/** Shared-Steve modes pick at .85 or less. A career Steve with a trained EXTRACTION stat goes higher. */
function legal(i: FlickInput, a: AthleteState, clean = .85): boolean { const [lo, hi] = pitchRange(a.stats); return !!i && num(i.yaw, -B.launch.maxYaw, B.launch.maxYaw) && num(i.pitch, lo, hi) && num(i.tension, 0, B.launch.maxTension) && num(i.release, -1, 1) && num(i.curl, -1, 1) && num(i.seed, -(2 ** 31), 2 ** 32) && num(i.extraction, 0, clean) && num(i.t0, 0, 1e6); }
const fair = (c: Conditions) => !!c && c.gravity === 1 && !c.launchScale && !c.boogerScale && !c.elasticityScale && num(Math.hypot(c.windX, c.windZ), 0, 9) && num(c.gust, 0, .7) && num(c.humidity, 0, 1) && num(c.temp, -14, 34);
export const WIND_LIMIT = 4;
/** A trained career Steve as the global board sees him: his own stats (training stops at 99), his real tiredness, and no gear. */
export function strip(a: AthleteState): AthleteState | null { if (!a?.stats || !STAT_KEYS.every(k => num(a.stats[k], 1, 99)) || !num(a.fatigue, 0, 100) || !num(a.morale, 0, 100) || !num(a.injury, 0, 1)) return null; return makeAthlete(makeStats(k => a.stats[k]), { fatigue: a.fatigue, morale: a.morale, injury: a.injury }); }
/** Replays the submitted inputs with the real physics and returns the score they actually earn. */
export function verify(board: string, attempts: RankedAttempt[], day?: string): Verdict {
  const no = (why: string): Verdict => ({ ok: false, why }); if (!Array.isArray(attempts) || !attempts.length || attempts.length > 90) return no('attempts');
  if (board === 'daily') { if (!day || !/^\d{4}-\d\d-\d\d$/.test(day) || attempts.length !== 3) return no('daily shape'); const d = dailySpec(day), b = boogerById(d.booger); const prev: Flick[] = []; let sum = 0, best = 0; for (let i = 0; i < 3; i++) { const inp = attempts[i]!.input; if (!legal(inp, d.athlete)) return no('input'); const st = eventSetup(d.event, d.reach, d.seed, i); const f = flick(d.athlete, b, d.cond, inp, st, .3); const s = scoreFlick(d.event, f, st, i, prev); prev.push(f); sum += s.score; best = Math.max(best, s.score); } return { ok: true, score: d.event === 'precision' ? sum : best }; }
  const cfg = ({ long: ['long', DREAM, 1], high: ['high', LEGEND, 1], accuracy: ['precision', LEGEND, 3], rapid: ['rapid', LEGEND, 60] } as Record<string, [EventId, AthleteState, number]>)[board]; if (!cfg) return no('board'); const [ev, fixed, max] = cfg; const own = board === 'long' && attempts[0]!.career === true, who = own ? strip(attempts[0]!.athlete) : fixed; if (!who) return no('athlete'); if (own && !num(attempts[0]!.pressure, 0, 1)) return no('pressure'); if (attempts.length > max || (board === 'accuracy' && attempts.length !== 3)) return no('count');
  let total = 0, best = 0, fatigue = 0, lastT = -1; const first = attempts[0]!; for (let i = 0; i < attempts.length; i++) { const a = attempts[i]!; if (!fair(a.cond) || !legal(a.input, who, own ? 1 : .85)) return no('input'); if (board === 'long' && Math.hypot(a.cond.windX, a.cond.windZ) > WIND_LIMIT + .01) return no('wind'); if (JSON.stringify(a.cond) !== JSON.stringify(first.cond)) return no('conditions changed');
    if (ev === 'rapid') { if (a.input.t0 - lastT < .3 || a.input.t0 - first.input.t0 > 31) return no('too fast'); lastT = a.input.t0; fatigue = Math.min(100, fatigue + 1.6 * (1.2 - who.stats.stamina / 100)); total += rapidPoints(flick({ ...who, fatigue }, REGULATION, a.cond, a.input)); continue; }
    const st = ev === 'precision' ? eventSetup('precision', a.reach, a.setupSeed, i) : eventSetup(ev, a.reach, a.setupSeed, i); if (ev === 'precision' && (a.reach < 90 || a.setupSeed !== first.setupSeed)) return no('target'); const f = flick(who, REGULATION, a.cond, a.input, st, own ? a.pressure : board === 'long' ? .3 : 0); const s = scoreFlick(ev, f, st, i); total += s.score; best = Math.max(best, s.score); }
  return { ok: true, score: ev === 'long' || ev === 'high' ? best : total };
}
