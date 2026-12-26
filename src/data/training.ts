import type { StatKey } from '../sim/types.ts';
export type DrillId = 'bench' | 'curls' | 'yoga' | 'tissue' | 'nose' | 'treadmill' | 'grip' | 'reaction' | 'meditation' | 'icebath';
export interface Drill { id: DrillId; name: string; main: StatKey; second?: StatKey; energy: number; risk: number; secs: number; how: string; blurb: string }
export const DRILLS: Drill[] = [
  { id: 'bench', name: 'Finger Bench Press', main: 'power', second: 'stamina', energy: 22, risk: .05, secs: 24, how: 'Tap when the ring closes on the bar.', blurb: 'Heavy things, up, repeatedly.' },
  { id: 'curls', name: 'Finger Curls', main: 'power', second: 'flexibility', energy: 18, risk: .04, secs: 24, how: 'Hold to curl. Keep the marker inside the green zone.', blurb: 'Curl yourself. You are the bicep.' },
  { id: 'yoga', name: 'Finger Yoga', main: 'flexibility', second: 'recovery', energy: 12, risk: .02, secs: 34, how: 'Drag to bend Steve into the ghost pose and hold it.', blurb: 'Downward digit. Happy cuticle.' },
  { id: 'tissue', name: 'Tissue Target Practice', main: 'accuracy', second: 'technique', energy: 14, risk: .02, secs: 30, how: 'Tap to flick when a tissue box crosses the sights. Skip the vases.', blurb: 'Moving boxes. Fragile vases. One nervous mother.' },
  { id: 'nose', name: 'Nose Exploration', main: 'extraction', second: 'luck', energy: 12, risk: .01, secs: 32, how: 'Drag to steer. Grab specimens, dodge the hairs.', blurb: 'A guided tour. There is no guide.' },
  { id: 'treadmill', name: 'Treadmill Training', main: 'stamina', second: 'recovery', energy: 20, risk: .03, secs: 26, how: 'Tap left and right on the beat as the belt speeds up.', blurb: 'Tiny treadmill. Enormous shoes.' },
  { id: 'grip', name: 'Grip Strength', main: 'grip', second: 'power', energy: 16, risk: .03, secs: 26, how: 'Slide to stay under the slipping soap.', blurb: 'Soap. Eel. Wet trophy.' },
  { id: 'reaction', name: 'Reaction Training', main: 'technique', second: 'focus', energy: 10, risk: .01, secs: 26, how: 'Tap the instant it turns green. Never on red.', blurb: 'Green means go. It has always meant go.' },
  { id: 'meditation', name: 'Meditation', main: 'focus', second: 'recovery', energy: 6, risk: 0, secs: 28, how: 'Hold still on the calm circle. Ignore everything else.', blurb: 'Empty the mind. Then the nose.' },
  { id: 'icebath', name: 'Ice Bath', main: 'recovery', second: 'stamina', energy: -22, risk: 0, secs: 24, how: 'Hold to sink, let go to breathe. Keep the shiver in the blue.', blurb: 'A tiny bucket. A tremendous shriek. Restores energy.' },
];
export const STAT_INFO: Record<StatKey, { name: string; short: string; does: string }> = {
  power: { name: 'Power', short: 'POW', does: 'Launch speed. +10 is about 3 m/s off the nail.' }, accuracy: { name: 'Accuracy', short: 'ACC', does: 'Less sideways scatter, and mistimed flicks pull less.' },
  flexibility: { name: 'Flexibility', short: 'FLX', does: 'Stores more tension and unlocks steeper launch angles.' }, stamina: { name: 'Stamina', short: 'STA', does: 'Tired flicks lose less speed. Cheaper training.' },
  technique: { name: 'Technique', short: 'TEC', does: 'More of the bend reaches the booger. More lift and curl.' }, extraction: { name: 'Extraction', short: 'EXT', does: 'Wider green zone in the nose. Better specimens.' },
  grip: { name: 'Grip', short: 'GRP', does: 'Lets you push past 100% with less risk of slipping.' }, focus: { name: 'Mental Focus', short: 'FOC', does: 'Widens the release window, most of all under pressure.' },
  recovery: { name: 'Recovery', short: 'REC', does: 'More energy back each week. Injuries heal faster.' }, luck: { name: 'Luck', short: 'LCK', does: 'Rarer specimens in casual play. No effect in ranked events.' },
};
