import type { AthleteState, Conditions, Mods, Stats, StatKey } from './types.ts';
import { STAT_KEYS } from './types.ts';
import type { AthleteDef } from '../data/athletes.ts';
import type { Venue } from '../data/venues.ts';
import { Rng, clamp, hash } from './rng.ts';

export const makeStats = (v: number | ((k: StatKey) => number)): Stats => Object.fromEntries(STAT_KEYS.map(k => [k, typeof v === 'number' ? v : v(k)])) as Stats;
export const makeAthlete = (stats: Stats, o: Partial<AthleteState> = {}): AthleteState => ({ stats, fatigue: 0, morale: 60, injury: 0, mods: {}, ...o });
/** Turn a rival's single ability number and biases into ten attributes. */
export function rivalStats(def: Pick<AthleteDef, 'id' | 'bias'>, ability: number): Stats {
  const r = new Rng(hash(def.id));
  return makeStats(k => clamp(Math.round(ability + r.range(-5, 5) + (def.bias[k] ?? 0)), 1, 96));
}
/** Rivals buy gear too: a small bonus that grows with ability, matching what the shop sells at that level. */
export const rivalMods = (ability: number): Mods => ({ speed: 0.018 * clamp((ability - 30) / 60), drag: 0, grip: 12 * clamp((ability - 20) / 70), accuracy: 6 * clamp((ability - 20) / 70) });

export function rollConditions(v: Venue, seed: number): Conditions & { weather: 'clear' | 'rain' | 'snow' } {
  const r = new Rng(seed ^ 0x51ed); const sp = r.range(v.wind[0], v.wind[1]), a = r.range(0, Math.PI * 2);
  const weather = r.pick(v.weather);
  return { windX: Math.sin(a) * sp, windZ: Math.cos(a) * sp, gust: v.indoor ? 0 : r.range(.1, .7), humidity: weather === 'rain' ? .97 : r.range(...v.humidity), temp: r.range(...v.temp), gravity: 1, surface: v.surface, indoor: !!v.indoor, weather };
}
export const CALM: Conditions = { windX: 0, windZ: 0, gust: 0, humidity: .5, temp: 18, gravity: 1, surface: 'track' };
