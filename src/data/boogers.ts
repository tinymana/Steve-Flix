import type { BoogerProps } from '../sim/types.ts';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export interface Booger extends BoogerProps {
  id: string; name: string; rarity: Rarity; color: string; inner: string;
  shape: 'blob' | 'sphere' | 'crust' | 'long' | 'double' | 'shard' | 'star' | 'ring'; glow?: number; metal?: boolean; fuzzy?: boolean; desc: string; edge: string;
}
type Row = [id: string, name: string, rarity: Rarity, mass: number, dia: number, moist: number, elast: number, stick: number, drag: number, fric: number, integ: number, spin: number,
  color: string, inner: string, shape: Booger['shape'], edge: string, desc: string, extra?: Partial<Booger>];
const R: Row[] = [
  ['regulation', 'Regulation Nugget', 'common', 1, 1, .45, .4, .4, 1, .5, .8, 1, '#8ee61c', '#d8ff6b', 'blob', 'Competition standard', 'Approved by the International Flick Federation after a nine-year committee process. Nobody on the committee will discuss it.'],
  ['classic', 'The Classic', 'common', 1.02, 1.02, .5, .42, .45, 1.02, .5, .75, 1, '#7fd420', '#c9f75a', 'blob', 'Does everything fine', 'Your grandfather flicked one of these. So did his. It is the white bread of boogers and we mean that with respect.'],
  ['little-green', 'The Little Green', 'common', .72, .8, .4, .45, .35, 1.14, .45, .6, 1.1, '#5fcf3a', '#b6ff7a', 'sphere', 'Light and quick off the nail', 'Small. Green. Has something to prove.'],
  ['crusty', 'The Crusty', 'common', .9, .96, .08, .5, .12, 1.12, .7, .42, .8, '#b9a84c', '#e2d98a', 'crust', 'Bounces for days', 'Aged in a dry climate. Notes of oak, regret and drywall.'],
  ['wet-one', 'The Wet One', 'common', 1.18, 1.05, .95, .2, .85, 1.06, .4, .9, .9, '#6fe0a0', '#d2ffe6', 'blob', 'Sticks where it lands', 'Lands once. Stays forever. Ask the ceiling of Room 204.'],
  ['dust-bunny', 'The Dust Bunny', 'common', .6, 1.12, .1, .3, .2, 1.45, .8, .5, 1.3, '#b3b6a6', '#e4e6da', 'blob', 'Rides the wind like a kite', 'Technically 60% carpet. Technically still legal.', { fuzzy: true }],
  ['spring-loaded', 'The Spring Loaded', 'uncommon', .95, .95, .3, .95, .15, 1, .35, .85, 1, '#39e07a', '#c0ffd6', 'sphere', 'Huge second bounce', 'It does not land so much as reconsider.'],
  ['rubber-band', 'The Rubber Band', 'uncommon', .92, .98, .35, .9, .2, .97, .4, .95, 1.4, '#a4e22b', '#eaffa0', 'long', 'Curves hard, never breaks', 'Stretched to eleven times its length in a lab. The lab has asked us to stop.'],
  ['sticky-situation', 'The Sticky Situation', 'uncommon', 1.1, 1, .7, .3, 1, 1.02, .6, .85, .9, '#c5dd1d', '#f3ff8f', 'blob', 'Grabs any target', 'Removed from three school desks and one governor.'],
  ['morning-special', 'The Morning Special', 'uncommon', 1.25, 1.1, .35, .4, .4, .98, .55, .7, .9, '#d6c832', '#fff49a', 'crust', 'Heavy carry', 'Best before 8 a.m. Pairs with black coffee and a long look in the mirror.'],
  ['double-decker', 'The Double Decker', 'uncommon', 1.35, 1.14, .5, .45, .5, 1.05, .5, .65, .8, '#6ccf1f', '#c9ff62', 'double', 'Momentum for two', 'Two boogers. One dream. Separate dressing rooms.'],
  ['green-giant', 'The Green Giant', 'rare', 1.7, 1.28, .5, .4, .45, .95, .5, .85, .7, '#2fae2a', '#9bff70', 'blob', 'Ignores the wind', 'Requires its own parking permit.'],
  ['frozen-nugget', 'The Frozen Nugget', 'rare', 1.12, .94, .02, .6, .02, .9, .12, .5, 1, '#8fe7ff', '#eafcff', 'shard', 'Skates after landing', 'Harvested at altitude from a man named Lars who does not want to talk about it.'],
  ['speed-demon', 'The Speed Demon', 'rare', .8, .86, .25, .5, .2, .78, .4, .62, 1, '#ff5a2a', '#ffd06b', 'long', 'Lowest drag in its class', 'Banned in Belgium. Beloved everywhere else.', { glow: .25 }],
  ['aero-avocado', 'The Aerodynamic Avocado', 'rare', 1.2, 1.02, .4, .45, .3, .74, .4, .8, 1.1, '#4f8f2f', '#d9e87a', 'long', 'Wind tunnel shape', 'Doctor Diggs spent eleven years on the profile. He missed two birthdays and one wedding. His.'],
  ['sneeze-rocket', 'The Sneeze Rocket', 'rare', .85, .95, .6, .5, .3, .88, .45, .48, 1.2, '#7af0c2', '#f0fff9', 'star', 'Explosive, slightly fragile', 'Comes pre-accelerated. Bless you.', { glow: .2 }],
  ['emerald-meteor', 'The Emerald Meteor', 'epic', 1.5, 1.05, .3, .55, .25, .8, .4, .92, 1, '#0fd977', '#b5ffd9', 'shard', 'Dense and slippery through air', 'Entered the atmosphere over Nevada and then, somehow, a nose.', { glow: .45 }],
  ['nuclear-nugget', 'The Nuclear Nugget', 'epic', 1.05, .95, .4, .7, .3, .82, .4, .6, 1.2, '#c6ff00', '#ffffff', 'crust', 'Glows. Goes.', 'Handled with tongs. The tongs are also glowing now.', { glow: .9 }],
  ['perfect-sphere', 'The Perfect Sphere', 'epic', 1.15, .92, .2, .6, .15, .76, .25, .95, .6, '#9dff4a', '#ffffff', 'sphere', 'Flies dead straight', 'Mathematicians wept. One of them ate it. He is no longer a mathematician.'],
  ['galactic-gob', 'The Galactic Gob', 'epic', 1.3, 1.12, .55, .5, .4, .78, .4, .85, 1.3, '#7b4dff', '#8dfff0', 'blob', 'Hangs in the air', 'If you hold it to your ear you can hear an older, larger nose.', { glow: .5 }],
  ['slingshot-special', 'The Slingshot Special', 'epic', .9, .9, .3, .85, .2, .8, .35, .9, 1.7, '#ff8a1f', '#fff0b0', 'long', 'Wild curve and lift', 'Leaves the nail twice. Physicists have asked it to choose.'],
  ['golden', 'The Golden Booger', 'legendary', 1.45, .98, .25, .6, .2, .72, .35, .98, 1, '#ffc928', '#fff6c2', 'blob', 'Everything, but gold', 'Worth more than the house it was found in. The house was then sold to look for more.', { glow: .35, metal: true }],
  ['philosophers-snot', "The Philosopher's Snot", 'legendary', 1.25, .95, .5, .6, .3, .7, .4, .9, 1.4, '#e0245e', '#ffd0e0', 'shard', 'Turns drag into distance', 'It asks: if a finger flicks in a forest, and no one is there to measure it, did you even train?', { glow: .5 }],
  ['infinity-glob', 'The Infinity Glob', 'legendary', 1.35, 1, .45, .98, .1, .75, .2, 1, 1.2, '#19c8ff', '#ffffff', 'ring', 'May never stop bouncing', 'One was flicked in 1987. It is currently passing through Ohio.', { glow: .55 }],
  ['forbidden-crust', 'The Forbidden Crust', 'legendary', 1.1, .92, .02, .8, .02, .68, .15, .72, 1, '#3b2b52', '#ff4bd8', 'crust', 'Fastest thing ever picked', 'The monks sealed it behind three doors. The fourth door was a mistake.', { glow: .6 }],
  ['destiny', 'The Booger of Destiny', 'legendary', 1.4, .96, .35, .65, .25, .66, .3, 1, 1.1, '#b6ff1f', '#ffffff', 'star', 'The one from the prophecy', 'It has been waiting for you. It is a little disappointed you took this long.', { glow: .8 }],
];
export const BOOGERS: Booger[] = R.map(([id, name, rarity, mass, diameter, moisture, elasticity, stickiness, drag, friction, integrity, spin, color, inner, shape, edge, desc, extra]) =>
  ({ id, name, rarity, mass, diameter, moisture, elasticity, stickiness, drag, friction, integrity, spin, color, inner, shape, edge, desc, ...extra }));
export const REGULATION = BOOGERS[0]!;
export const COLLECTIBLES = BOOGERS.slice(1);
export const boogerById = (id: string) => BOOGERS.find(b => b.id === id) ?? REGULATION;
export const RARITY: Record<Rarity, { color: string; label: string; weight: number }> = {
  common: { color: '#9fb3c8', label: 'Common', weight: 58 }, uncommon: { color: '#7be04a', label: 'Uncommon', weight: 26 },
  rare: { color: '#39a9ff', label: 'Rare', weight: 11 }, epic: { color: '#b46bff', label: 'Epic', weight: 4 }, legendary: { color: '#ffc928', label: 'Legendary', weight: 1 },
};
/** Nose zones: where you dig decides what you find and how touchy it is. */
export interface NoseZone { id: string; name: string; blurb: string; band: number; drift: number; tickle: number; rarity: number; likes: string[] }
export const NOSE_ZONES: NoseZone[] = [
  { id: 'porch', name: 'The Front Porch', blurb: 'Easy pickings. Dry, crusty, honest.', band: .34, drift: .5, tickle: .5, rarity: 0, likes: ['crusty', 'classic', 'dust-bunny', 'morning-special', 'forbidden-crust'] },
  { id: 'cave', name: 'The Damp Cave', blurb: 'Wetter. Stickier. Echoes.', band: .28, drift: .75, tickle: .75, rarity: .5, likes: ['wet-one', 'sticky-situation', 'green-giant', 'double-decker', 'galactic-gob'] },
  { id: 'bend', name: 'The Septum Bend', blurb: 'Springy specimens on a blind corner.', band: .24, drift: 1, tickle: .9, rarity: 1, likes: ['spring-loaded', 'rubber-band', 'sneeze-rocket', 'slingshot-special', 'infinity-glob'] },
  { id: 'attic', name: 'The Attic', blurb: 'One wrong move and everybody sneezes.', band: .19, drift: 1.3, tickle: 1.3, rarity: 2.2, likes: ['frozen-nugget', 'speed-demon', 'emerald-meteor', 'perfect-sphere', 'golden', 'destiny'] },
];
