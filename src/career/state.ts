import type { Look } from '../data/athletes.ts';
import { STEVE_LOOK, ATHLETES, FIRST_NAMES, LAST_NAMES, FLAGS } from '../data/athletes.ts';
import type { EventId } from '../data/events.ts';
import { EVENTS } from '../data/events.ts';
import { BALANCE as B } from '../data/balance.ts';
import { ITEMS, COACHES, GYMS, itemById, type Slot } from '../data/equipment.ts';
import { makeStats } from '../sim/athlete.ts';
import type { AthleteState, FlickInput, Mods, Stats, Conditions } from '../sim/types.ts';
import { Rng, clamp } from '../sim/rng.ts';

export const SAVE_VERSION = 3;
export interface Rel { met: number; won: number; lost: number; heat: number; note?: string }
export interface Pro { id: string; name: string; country: string; age: number; ability: number; peak: number; points: number; gold: number; wins: number; pb: number; look: Partial<Look>; featured?: boolean; retired?: boolean }
export interface Rec { value: number; holder: string; name: string; year: number; venue?: string }
export interface ReplayRec { id: string; when: number; title: string; event: EventId; venue: string; booger: string; input: FlickInput; athlete: AthleteState; look: Look; cond: Conditions; setupSeed: number; reach: number; attempt: number; pressure: number; official: number; total: number; apex: number; grade: string; wr?: boolean; trick?: number }
export interface Contract { sponsor: string; weeksLeft: number; progress: number[]; done: boolean; signedYear: number }
export interface Headline { year: number; week: number; text: string; hot?: boolean }
export interface SeasonLog { year: number; events: number; wins: number; podiums: number; best: number; rank: number; earnings: number }
export interface Fixture { week: number; tier: number; event: EventId; venue: string; seed: number; done?: boolean; place?: number }
export interface Career {
  v: number; created: number; name: string; country: string; seed: number; year: number; season: number; week: number; age: number;
  stats: Stats; xp: Stats; energy: number; morale: number; injury: { weeks: number; severity: number; name: string } | null; injuries: number; wear: number;
  money: number; earned: number; rep: number; fans: number; points: number; trainedThisWeek: number; look: Look; owned: string[]; equipped: Partial<Record<Slot, string>>; coach: string; gym: number; coachWeek: number;
  pbs: Partial<Record<EventId, number>>; sbs: Partial<Record<EventId, number>>; attempts: number; perfects: number; legends: number; events: number; wins: number; podiums: number; gold: number; silver: number; bronze: number; olyGold: number; wrs: number; titles: string[]; drills: Record<string, number>; bestTier: number;
  pros: Pro[]; rels: Record<string, Rel>; records: Record<EventId, Rec>; recordLog: { event: EventId; rec: Rec }[]; contracts: Contract[]; offers: string[]; fixtures: Fixture[]; news: Headline[]; log: SeasonLog[]; results: { year: number; week: number; tier: number; event: EventId; place: number; score: number }[]; seasonStats: { events: number; wins: number; podiums: number; earnings: number }; flixSince: string | null; flixLost: number; retired?: boolean;
}
export function freshRecords(): Record<EventId, Rec> { return Object.fromEntries(EVENTS.map(e => { const a = ATHLETES.find(x => x.id === e.holder) ?? ATHLETES[0]!; return [e.id, { value: B.wr[e.id]!, holder: a.id, name: a.name, year: e.year }]; })) as Record<EventId, Rec>; }
export function makePro(r: Rng, i: number, age?: number, ability?: number): Pro { const country = r.chance(.42) ? 'USA' : r.pick(Object.keys(FLAGS).filter(f => f !== 'UNK')); const ab = ability ?? clamp(3 + 81 * r.next() ** 1.2, 3, 88); const hue = ['#c8202a', '#1f57d6', '#12a05a', '#ffc928', '#7b2cff', '#ff7a1a', '#19c8d8', '#ff4fa3', '#f4f4f4', '#2a2a33']; const c1 = r.pick(hue), c2 = r.pick(hue); return { id: `g${i}`, name: `${r.pick(FIRST_NAMES)} ${r.pick(LAST_NAMES)}`, country, age: age ?? r.int(18, 38), ability: ab, peak: clamp(ab + r.range(0, 14), 0, 91), points: 0, gold: 0, wins: 0, pb: 0, look: { skin: r.pick(['#f0a878', '#e0a274', '#c07c50', '#8a5332', '#5d3722', '#f7cdb0']), girth: r.range(.78, 1.35), height: r.range(.85, 1.18), muscle: ab / 90, band: c1, top: c2, trim: c1, shorts: r.pick(hue), shoe: r.pick(hue), ...(r.chance(.2) ? { stache: r.pick(['chevron', 'pencil', 'walrus', 'handlebar'] as const) } : {}), ...(r.chance(.12) ? { shades: r.pick(['aviator', 'visor', 'round'] as const) } : {}) } }; }
const rankPts = (ab: number) => Math.round(3.2 * Math.exp(ab / 15.5));
export function newCareer(name: string, country: string, seed: number, records = freshRecords()): Career {
  const r = new Rng(seed); const pros: Pro[] = ATHLETES.map(a => ({ id: a.id, name: a.name, country: a.country, age: a.age, ability: a.ability, peak: clamp(a.ability + (a.age < 26 ? 5 : 1), 0, 94), points: 0, gold: 0, wins: 0, pb: 0, look: a.look, ...(a.featured && { featured: true }) })); for (let i = 0; i < 130; i++) pros.push(makePro(r, i)); for (const p of pros) p.points = Math.round(rankPts(p.ability) * r.range(.8, 1.2));
  return { v: SAVE_VERSION, created: Date.now(), name, country, seed, year: 2026, season: 1, week: 1, age: 18, stats: makeStats(k => (k === 'luck' ? 12 : k === 'power' || k === 'technique' ? 8 : 10)), xp: makeStats(0), energy: 100, morale: 62, injury: null, injuries: 0, wear: 0, money: 40, earned: 0, rep: 0, fans: 3, points: 0, trainedThisWeek: 0, look: { ...STEVE_LOOK }, owned: ITEMS.filter(i => i.price === 0).map(i => i.id), equipped: { band: 'band-red', shoes: 'shoe-red', uniform: 'kit-classic', celebration: 'c-pump', entrance: 'e-jog' }, coach: 'none', gym: 0, coachWeek: 0, pbs: {}, sbs: {}, attempts: 0, perfects: 0, legends: 0, events: 0, wins: 0, podiums: 0, gold: 0, silver: 0, bronze: 0, olyGold: 0, wrs: 0, titles: [], drills: {}, bestTier: 1, pros, rels: {}, records, recordLog: [], contracts: [], offers: [], fixtures: [], news: [{ year: 2026, week: 1, text: 'Local mother reports son has "stopped using tissues entirely"' }], log: [], results: [], seasonStats: { events: 0, wins: 0, podiums: 0, earnings: 0 }, flixSince: null, flixLost: 0 };
}
export const strength = (s: Stats) => (s.power * .42 + s.technique * .2 + s.flexibility * .1 + s.accuracy * .08 + s.focus * .12 + s.grip * .08);
export const muscleOf = (s: Stats) => clamp((s.power * .75 + s.stamina * .25 - 8) / 82, 0, 1.1);
export function lookOf(c: Career): Look { const l: Look = { ...c.look, muscle: muscleOf(c.stats) }; for (const id of Object.values(c.equipped)) { const it = id && itemById(id); if (it && it.look) Object.assign(l, it.look); } return l; }
export function modsOf(c: Career): Mods { const m: Mods = {}; for (const id of Object.values(c.equipped)) { const it = id ? itemById(id) : undefined; if (it?.mods) for (const [k, v] of Object.entries(it.mods)) m[k as keyof Mods] = (m[k as keyof Mods] ?? 0) + v!; } return m; }
/** Careers peak in the late twenties and fade gently after 34. */
export const ageFactor = (age: number) => (age < 22 ? .97 + (age - 18) * .0075 : age <= 33 ? 1 : Math.max(.78, 1 - (age - 33) * .012));
export function athleteOf(c: Career, extraFatigue = 0, ranked = false): AthleteState { const f = ageFactor(c.age); const stats = { ...c.stats }; for (const k of ['power', 'flexibility', 'stamina', 'recovery'] as const) stats[k] = Math.max(1, stats[k] * f); return { stats, fatigue: clamp(100 - c.energy + extraFatigue, 0, 100), morale: c.morale, injury: c.injury ? c.injury.severity : 0, mods: ranked ? {} : modsOf(c) }; }
export const worldRank = (c: Career) => 1 + c.pros.filter(p => !p.retired && p.points > c.points).length;
export const nationalRank = (c: Career) => 1 + c.pros.filter(p => !p.retired && p.country === c.country && p.points > c.points).length;
export const news = (c: Career, text: string, hot = false) => { c.news.unshift({ year: c.year, week: c.week, text, ...(hot && { hot }) }); c.news.length = Math.min(c.news.length, 40); };
export const coachOf = (c: Career) => COACHES.find(x => x.id === c.coach) ?? COACHES[0]!; export const gymOf = (c: Career) => GYMS[c.gym]!;
export const legacy = (c: Career) => Math.round(c.gold * 90 + c.silver * 45 + c.bronze * 25 + c.olyGold * 450 + c.wrs * 380 + c.wins * 14 + (c.pbs.long ?? 0) * 6 + c.titles.length * 60 + Math.sqrt(c.earned) * .9 + c.log.length * 12 + c.rep * .35);
export const holdsWR = (c: Career) => c.records.long.holder === 'steve';
