import { LEAGUES, SEASON_WEEKS, leagueByTier, type League } from '../data/leagues.ts';
import type { EventId } from '../data/events.ts';
import { EVENTS, eventById, fmtScore } from '../data/events.ts';
import { venueById } from '../data/venues.ts';
import { DRILLS, type Drill } from '../data/training.ts';
import { SPONSORS, type GoalKind } from '../data/sponsors.ts';
import { DETHRONED, PHRASE } from '../data/steveflix.ts';
import { itemById } from '../data/equipment.ts';
import { STAT_KEYS, type StatKey } from '../sim/types.ts';
import { Rng, clamp } from '../sim/rng.ts';
import { coachOf, gymOf, makePro, nationalRank, news, worldRank, type Career, type Fixture, type Pro } from './state.ts';
import { runField, entrants } from './tournament.ts';

export function buildSeason(c: Career) {
  const r = new Rng(c.seed + c.season * 7919); c.fixtures = []; for (const L of LEAGUES) { if (L.everyYears && c.season % L.everyYears !== 0) continue; L.weeks.forEach((week, i) => { const venue = r.pick(L.venues); if (L.tier === 10) { L.events.forEach(ev => c.fixtures.push({ week, tier: L.tier, event: ev, venue: 'olympic', seed: r.int(1, 1e9) })); return; } c.fixtures.push({ week, tier: L.tier, event: L.events[(i + (c.season - 1)) % L.events.length]!, venue, seed: r.int(1, 1e9) }); }); }
  // Every league guarantees at least one Long Flick a season: qualifying marks depend on it.
  for (const L of LEAGUES) { const f = c.fixtures.filter(x => x.tier === L.tier); if (f.length && !f.some(x => x.event === 'long')) f[0]!.event = 'long'; } c.fixtures.sort((a, b) => a.week - b.week || a.tier - b.tier);
}
export interface Gate { ok: boolean; why: string[] }
export function eligible(c: Career, L: League): Gate {
  const why: string[] = [], pb = c.pbs.long ?? 0; if (L.req.pb && pb < L.req.pb) why.push(`Long Flick PB ${L.req.pb} m (yours: ${pb.toFixed(1)})`); if (L.req.rep && c.rep < L.req.rep) why.push(`Reputation ${L.req.rep} (yours: ${Math.floor(c.rep)})`); if (L.req.national && nationalRank(c) > L.req.national) why.push(`National rank top ${L.req.national} (yours: ${nationalRank(c)})`); if (L.req.world && worldRank(c) > L.req.world) why.push(`World rank top ${L.req.world} (yours: ${worldRank(c)})`); return { ok: !why.length, why };
}
export const canEnter = (c: Career, f: Fixture): Gate => { const L = leagueByTier(f.tier), g = eligible(c, L); const why = [...g.why]; if (f.done) why.push('Already played'); if (f.week !== c.week) why.push(`Held in week ${f.week}`); if (c.energy < 15) why.push('Too tired: needs 15 energy'); if (c.injury && c.injury.severity > .5) why.push(`Injured: ${c.injury.name}`); if (c.money < L.fee) why.push(`Travel and entry cost $${L.fee}`); return { ok: !why.length, why }; };

// ---- training
/** Points gained for a session. Gains shrink as an attribute climbs, with age, and when tired. */
export function trainingGain(c: Career, stat: StatKey, score: number, share: number, simulated = false): number {
  const v = c.stats[stat], dim = Math.pow(clamp(1 - v / 102), .88); const coach = coachOf(c); const boost = 1 + gymOf(c).boost + (coach.stats.includes(stat) ? coach.boost : coach.boost * .25) + (itemById(c.equipped.weights ?? '')?.train ?? 0); const age = c.age < 25 ? 1.1 : c.age < 31 ? 1 : c.age < 36 ? .72 : .45; const tired = c.energy > 45 ? 1 : .55 + c.energy / 100; const over = [1, .9, .7, .45, .3][Math.min(4, c.trainedThisWeek)]!; const mor = .85 + c.morale / 330; return 2.95 * share * (.25 + .85 * clamp(score / 100)) * dim * boost * age * tired * over * mor * (simulated ? .6 : 1);
}
export interface TrainResult { gains: { stat: StatKey; from: number; to: number }[]; energy: number; injured: string | null }
const INJ = ['Hangnail', 'Jammed knuckle', 'Papercut, severe', 'Cuticle strain', 'Doorframe incident', 'Tennis finger'];
export function applyTraining(c: Career, d: Drill, score: number, simulated: boolean, r: Rng): TrainResult {
  const gains: TrainResult['gains'] = []; const g = (s: StatKey, sh: number) => { const from = c.stats[s], a = trainingGain(c, s, score, sh, simulated); c.stats[s] = clamp(from + a, 1, 99); gains.push({ stat: s, from, to: c.stats[s] }); }; g(d.main, 1); if (d.second) g(d.second, .45); const cost = d.energy > 0 ? d.energy * (1.12 - .4 * c.stats.stamina / 100) : d.energy * (.6 + .6 * score / 100); c.energy = clamp(c.energy - cost, 0, 100); c.trainedThisWeek++; c.morale = clamp(c.morale + (score > 75 ? 2 : score < 35 ? -2 : 0), 0, 100); c.drills[d.id] = (c.drills[d.id] ?? 0) + 1; const risk = d.risk * (c.energy < 30 ? 3.2 : c.energy < 50 ? 1.6 : .5) * (1 + Math.max(0, c.trainedThisWeek - 2) * .7) * (1 + Math.max(0, c.age - 30) * .05); let injured: string | null = null; if (!c.injury && r.chance(risk)) { injured = r.pick(INJ); hurt(c, injured, r); } return { gains, energy: cost, injured };
}
export function hurt(c: Career, name: string, r: Rng) { const sev = r.range(.18, .75); c.injury = { weeks: Math.max(1, Math.round(sev * 5 * (1.25 - c.stats.recovery / 130))), severity: sev, name }; c.injuries++; c.morale = clamp(c.morale - 7, 0, 100); news(c, `${c.name} sidelined: ${name.toLowerCase()}. Fans send tiny bandages.`); }
export const maxSessions = 4;

// ---- the week
export interface WeekReport { lines: string[]; revoked: boolean; seasonEnd: boolean; wrBy: string | null }
export function advanceWeek(c: Career): WeekReport {
  const r = new Rng(c.seed ^ (c.season * 1009 + c.week * 131)); const lines: string[] = []; let revoked = false, wrBy: string | null = null; for (const f of c.fixtures.filter(x => x.week === c.week && !x.done)) { const out = simulateFixture(c, f, r); f.done = true; if (out.wr) { wrBy = out.wr; if (f.event === 'long' && out.lost) revoked = true; } if (f.tier >= 7 || eligible(c, leagueByTier(f.tier)).ok) lines.push(`${leagueByTier(f.tier).short} ${eventById(f.event).name}: ${out.winner} wins with ${out.score}`); }
  const coach = coachOf(c); if (coach.weekly) { if (c.money >= coach.weekly) c.money -= coach.weekly; else { lines.push(`${coach.name} left. Something about being paid.`); c.coach = 'none'; } } for (const k of [...c.contracts]) { const s = SPONSORS.find(x => x.id === k.sponsor)!; c.money += s.weekly; c.earned += s.weekly; k.weeksLeft--; if (k.weeksLeft <= 0) { if (!k.done) { c.rep = Math.max(0, c.rep - 4); lines.push(`${s.name} did not renew. They seemed sad about it.`); } else lines.push(`${s.name} contract complete.`); c.contracts = c.contracts.filter(x => x !== k); } }
  const rest = (c.trainedThisWeek === 0 ? 16 : 0) + 22 + c.stats.recovery * .26 + [0, 0, 4, 8, 12][c.gym]! + (itemById(c.equipped.recovery ?? '')?.rest ?? 0); c.energy = clamp(c.energy + rest, 0, 100); c.morale = clamp(c.morale + (62 - c.morale) * .12, 0, 100); if (c.injury) { c.injury.weeks -= 1; if (c.injury.weeks <= 0) { lines.push(`${c.injury.name} healed.`); c.injury = null; } } for (const p of c.pros) p.points *= .985; c.points *= .985; c.trainedThisWeek = 0; c.week++;
  let seasonEnd = false; if (c.week > SEASON_WEEKS) { seasonEnd = true; endSeason(c, r); } refreshOffers(c, r); if (r.chance(.3)) flavourNews(c, r); return { lines, revoked, seasonEnd, wrBy };
}
function flavourNews(c: Career, r: Rng) { const x = r.pick(c.pros.filter(p => p.featured && !p.retired)); news(c, r.pick([`${x.name} spotted training with "a much larger nose"`, `Scientists: finger-flicking "technically cardio"`, `${x.name} denies glove allegations`, `Tissue sales down 11% as youth participation soars`, `${x.name} unveils signature sneaker, trips over it`, `Poll: 4 in 5 fingers dream of ${PHRASE}`, `Town of ${r.pick(['Dribbleton', 'Upper Sneeze', 'Mucus Falls'])} renames library after athlete who has never been in it`, `Parents' group calls sport "disgusting", requests front-row seats`])); }
export function simulateFixture(c: Career, f: Fixture, r: Rng) {
  const L = leagueByTier(f.tier); const field = entrants(c, L, f, r, false); const res = runField(c, L, f, field, r); award(c, L, f, res.table.map(t => t.pro), false); const w = res.table[0]!; let wr: string | null = null, lost = false; const best = res.table.reduce((a, b) => (b.top > a.top ? b : a)); if (best.top > c.records[f.event].value && recordable(f.event)) { lost = c.records[f.event].holder === 'steve'; const old = c.records[f.event]; setRecord(c, f.event, best.top, best.pro.id, best.pro.name, f.venue); wr = best.pro.name; news(c, `WORLD RECORD: ${best.pro.name} takes the ${eventById(f.event).name} mark to ${fmtScore(f.event, best.top)} (was ${fmtScore(f.event, old.value)})`, true); if (lost && f.event === 'long') { c.flixSince = null; c.flixLost++; news(c, DETHRONED, true); } } return { winner: w.pro.name, score: fmtScore(f.event, w.score), wr, lost };
}
export const recordable = (e: EventId) => EVENTS.some(x => x.id === e);
export function setRecord(c: Career, ev: EventId, value: number, holder: string, name: string, venue?: string) { const rec = { value: +value.toFixed(2), holder, name, year: c.year, ...(venue && { venue }) }; c.recordLog.unshift({ event: ev, rec: c.records[ev] }); c.records[ev] = rec; }
/** Points and trophies for a finished event, best first. */
export function award(c: Career, L: League, _f: Fixture, order: (Pro | null)[], _p: boolean) { order.forEach((p, i) => { const pts = L.points * ([1, .7, .52, .4, .32, .26, .21, .17][i] ?? .06); if (p) { p.points += pts; if (i === 0) p.wins++; if (i === 0 && L.tier >= 7) p.gold++; } }); }
export const placePoints = (L: League, place: number) => L.points * ([1, .7, .52, .4, .32, .26, .21, .17][place - 1] ?? .06);
export const placePrize = (L: League, place: number) => Math.round(L.prize * ([1, .55, .32, .16, .1, .07, .05, .04][place - 1] ?? 0));

export function endSeason(c: Career, r: Rng) {
  c.log.push({ year: c.year, events: c.seasonStats.events, wins: c.seasonStats.wins, podiums: c.seasonStats.podiums, best: c.sbs.long ?? 0, rank: worldRank(c), earnings: c.seasonStats.earnings }); news(c, `Season ${c.season} closes. ${c.name} ends the year world number ${worldRank(c)}.`); c.season++; c.year++; c.age++; c.week = 1; c.sbs = {}; c.seasonStats = { events: 0, wins: 0, podiums: 0, earnings: 0 }; if (c.age > 33) for (const k of ['power', 'flexibility', 'stamina', 'recovery'] as const) c.stats[k] = Math.max(5, c.stats[k] - (c.age - 32) * .14);
  let n = c.pros.length; for (const p of [...c.pros]) { if (p.retired) continue; p.age++; if (p.age < 27) p.ability += (p.peak - p.ability) * .28 + r.range(-.5, 1); else if (p.age > 33) p.ability -= r.range(.2, 1.5) * (p.featured ? .45 : 1); else p.ability += r.range(-.8, .9); p.ability = clamp(p.ability, 3, 94); if (p.age > (p.featured ? 44 : 38) && r.chance(p.featured ? .16 : .35)) { p.retired = true; if (p.featured) news(c, `${p.name} retires, for real this time. Probably.`); c.pros.push(makePro(r, n++, r.int(17, 20), r.range(10, 46))); } } c.pros = c.pros.filter(p => !p.retired || p.featured || c.rels[p.id]); buildSeason(c);
}
export function refreshOffers(c: Career, r: Rng) { const rank = worldRank(c); c.offers = SPONSORS.filter(s => c.rep >= s.req.rep && c.bestTier >= s.req.tier && (!s.req.world || rank <= s.req.world) && !c.contracts.some(k => k.sponsor === s.id)).map(s => s.id); void r; }
export const MAX_CONTRACTS = 3;
export function signSponsor(c: Career, id: string): boolean { const s = SPONSORS.find(x => x.id === id); if (!s || c.contracts.length >= MAX_CONTRACTS || !c.offers.includes(id)) return false; c.contracts.push({ sponsor: id, weeksLeft: s.weeks, progress: s.goals.map(() => 0), done: false, signedYear: c.year }); c.money += s.signing; c.earned += s.signing; c.offers = c.offers.filter(x => x !== id); news(c, `${c.name} signs with ${s.name}. "${s.tag}"`); return true; }
export function goal(c: Career, kind: GoalKind, n = 1, value?: number): string[] { const done: string[] = []; for (const k of c.contracts) { if (k.done) continue; const s = SPONSORS.find(x => x.id === k.sponsor)!; s.goals.forEach((g, i) => { if (g.kind !== kind) return; if (kind === 'distance') { if ((value ?? 0) >= g.n) k.progress[i] = g.n; } else k.progress[i] = Math.min(g.n, (k.progress[i] ?? 0) + n); }); if (s.goals.every((g, i) => (k.progress[i] ?? 0) >= g.n)) { k.done = true; c.money += s.bonus; c.earned += s.bonus; c.rep += 6; done.push(s.name); } } return done; }
export const drillById = (id: string) => DRILLS.find(d => d.id === id)!; export const avgStat = (c: Career) => STAT_KEYS.reduce((a, k) => a + c.stats[k], 0) / STAT_KEYS.length; void venueById;
