import { clamp } from '../sim/rng.ts';
/** One flat bag of numbers per frame. Every animation writes a target; the rig springs toward it. */
export const REST = {
  x: 0, y: 0, z: 0, hip: .7, lean: 0, turn: 0, roll: 0, bend: 0, side: 0, twist: 0, stretch: 1, splay: .45,
  lfx: .3, lfy: 0, lfz: .02, lfp: 0, rfx: .3, rfy: 0, rfz: .02, rfp: 0,
  lhx: .5, lhy: -.52, lhz: .22, rhx: .5, rhy: -.52, rhz: .22, elbow: 0, point: 0,
  brow: .25, browY: 0, browSkew: 0, lid: .16, lowlid: .1, lookX: 0, lookY: 0, mOpen: 0, mSmile: .4, mWide: .4, mTeeth: 0, mSkew: .3,
};
export type Pose = typeof REST;
type Anim = (p: Pose, t: number, a: number, w: number) => void;
const sin = Math.sin, PI2 = Math.PI * 2, ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
const breathe = (p: Pose, w: number, k = 1) => { p.stretch = 1 + sin(w * 2.1) * .012 * k; p.hip += sin(w * 2.1) * .008 * k; };
const fists = (p: Pose) => { p.lhx = .62; p.lhy = .1; p.lhz = .55; p.rhx = .62; p.rhy = .1; p.rhz = .55; };
const wide = (p: Pose, k = 1) => { p.lfx = p.rfx = .3 + .2 * k; p.hip = .7 - .1 * k; };
const happy = (p: Pose, o = .8) => { p.mOpen = o; p.mSmile = 1; p.mWide = .8; p.mTeeth = .2; p.brow = -.2; p.browY = .8; p.lid = 0; p.lowlid = .5; };
const sad = (p: Pose) => { p.mSmile = -.9; p.mOpen = 0; p.brow = -.9; p.browY = .4; p.lid = .35; p.lookY = -.4; p.mWide = .2; p.mSkew = 0; };
const jogCycle = (p: Pose, w: number, sp: number, k: number) => {
  const a = w * sp, s = sin(a), c = Math.cos(a); p.lfy = Math.max(0, s) * .3 * k; p.rfy = Math.max(0, -s) * .3 * k; p.lfz = c * .24 * k; p.rfz = -c * .24 * k; p.lfp = -Math.max(0, s) * .6; p.rfp = -Math.max(0, -s) * .6; p.lfx = p.rfx = .17; p.splay = .1; p.hip = .7 + Math.abs(c) * .05 * k; p.lhz = -c * .5 * k + .25; p.rhz = c * .5 * k + .25; p.lhx = p.rhx = .4; p.lhy = p.rhy = -.2; p.elbow = -.4; p.side = s * .06; p.lean = .06; p.bend = .08 + Math.abs(c) * .06;
};
const A = {
  idle: (p, _t, _a, w) => { breathe(p, w, 1.5); p.side = sin(w * .9) * .05; p.lookX = sin(w * .37) > .75 ? .5 : sin(w * .29) < -.8 ? -.5 : 0; p.lhx = p.rhx = .56; p.lhy = p.rhy = -.42; p.lhz = p.rhz = .1; p.elbow = -.2; },
  hero: (p, _t, _a, w) => { breathe(p, w, 1.4); wide(p, 1.2); fists(p); p.lhy = p.rhy = .18; p.lhx = p.rhx = .7; p.lhz = p.rhz = .32; p.side = -.16 + sin(w * 1.1) * .03; p.brow = .85; p.lookY = .25; p.lookX = .25; p.lid = .2; p.lowlid = .25; p.mSmile = .6; p.mSkew = .9; },
  lookAround: (p, t, _a, w) => { breathe(p, w); p.twist = sin(t * 1.3) * .8; p.lookX = sin(t * 1.3) * .7; p.browY = .4; p.brow = 0; p.mSmile = .1; },
  stretch: (p, t, _a, w) => { breathe(p, w); wide(p, .8); const k = sin(t * 1.6); p.side = k * .85; p.lhy = k > 0 ? .9 : -.5; p.rhy = k < 0 ? .9 : -.5; p.lhx = k > 0 ? -.2 : .5; p.rhx = k < 0 ? -.2 : .5; p.lid = .5; p.mWide = .3; p.brow = -.1; },
  jog: (p, _t, _a, w) => jogCycle(p, w, 9, 1),
  run: (p, _t, a, w) => { jogCycle(p, w, 9 + a * 11, 1 + a * .3); p.lean = .1 + a * .15; if (a > .55) { p.mOpen = .4; p.mTeeth = 1; p.brow = .5; p.browY = .5; } },
  strut: (p, _t, _a, w) => { jogCycle(p, w, 5, .8); p.bend = -.18; p.side = sin(w * 5) * .16; p.lid = .5; p.mSmile = .8; p.lookY = .2; },
  warmup: (p, t, _a, w) => { const a = t * 6; p.lhx = .1 + .7 * Math.abs(sin(a)); p.rhx = p.lhx; p.lhy = p.rhy = sin(a) * .9; p.lhz = p.rhz = .1; p.lfx = p.rfx = .2 + .22 * clamp(sin(a) * .5 + .5); p.hip = .72; p.y = Math.max(0, sin(a * 2)) * .06; p.lfy = p.rfy = p.y; p.mOpen = .3; p.mSmile = .5; breathe(p, w); },
  focus: (p, _t, _a, w) => { breathe(p, w, .7); wide(p, .5); p.brow = .7; p.lid = .3; p.lowlid = .3; p.mSmile = 0; p.mWide = .15; p.bend = .05; p.lhx = p.rhx = .55; p.lhy = p.rhy = -.35; p.lhz = p.rhz = .35; },
  load: (p, t, _a, w) => { breathe(p, w); wide(p, .6); const k = ease(t * 2); p.rhx = .1 - .5 * k; p.rhy = .3 + .65 * k; p.rhz = .55; p.bend = .28 * k; p.lookY = .7; p.browY = .5; p.brow = 0; p.mOpen = .15; },
  /** a = tension 0..1.25 */
  pull: (p, _t, a, w) => { const k = Math.min(a, 1), o = clamp((a - 1) / .25); wide(p, .6 + k * .7); p.bend = -(1.75 * k + .45 * o); p.lean = -.1 * k; p.z = .06 * k; p.hip -= .07 * k; p.stretch = 1 + .05 * k + .03 * o; p.lfz = -.14 * k; p.rfz = .2 * k; p.lhx = p.rhx = .5 + .25 * k; p.lhy = -.4 + .3 * k; p.rhy = p.lhy; p.lhz = p.rhz = .2 + .55 * k; p.brow = .4 + .6 * k; p.browY = -.2 * k + sin(w * 30) * .1 * o; p.lid = .15 + .35 * k * (1 - o); p.lowlid = .2 + .5 * k; p.mTeeth = k > .3 ? 1 : 0; p.mOpen = .05 + .3 * k + .25 * o; p.mSmile = -.2 * k; p.mWide = .4 + .5 * k; p.mSkew = 0; p.lookY = -.3 * k; },
  flick: (p, t) => { wide(p, 1.3); const k = ease(t * 4); p.bend = 1.35 - .55 * ease((t - .18) * 2); p.lean = .24 - .12 * k; p.hip = .56; p.z = .12; p.rfz = .32; p.lfz = -.28; p.lfp = .5; p.lfy = .03; p.rhx = .05; p.rhy = .12; p.rhz = 1; p.point = 1; p.lhx = .7; p.lhy = -.2; p.lhz = -.6; p.brow = .8; p.mOpen = .75; p.mSmile = .5; p.mWide = .8; p.mTeeth = .3; p.lid = 0; p.stretch = 1.08 - .08 * k; p.lookY = .4; },
  tiredFlick: (p, t) => { wide(p, .4); p.bend = .9 - .2 * ease(t * 2); p.side = .3; p.hip = .55; p.lhy = p.rhy = -.8; p.lid = .6; p.mOpen = .3; p.mSmile = -.4; p.brow = -.6; },
  watch: (p, t, _a, w) => { wide(p, .3); p.bend = -.18 + sin(w * 3) * .02; p.rhx = -.35; p.rhy = .98; p.rhz = .55; p.lhx = .5; p.lhy = -.35; p.lhz = .1; p.lookY = .5; p.browY = .7; p.brow = -.1; p.lid = 0; p.mOpen = .25 + .1 * sin(w * 4); p.mSmile = .2; p.mWide = .1; p.lfp = p.rfp = 0; p.y = Math.min(.03, t * .05); },
  celebrate: (p, _t, _a, w) => { const a = w * 8, h = Math.max(0, sin(a)); p.y = h * .4; p.lfy = p.rfy = h * .36; wide(p, 1 - h); p.hip = .68 - (1 - h) * .08; p.lhx = p.rhx = .5; p.lhy = .7 + .25 * sin(a); p.rhy = p.lhy; p.lhz = p.rhz = .2; p.bend = sin(a) * .22; p.side = sin(a * .5) * .22; happy(p, .85); p.lfp = p.rfp = -h * .5; p.stretch = 1 + h * .06; },
  worm: (p, _t, _a, w) => { const s = sin(w * 5); p.bend = s * 1.3; p.side = Math.cos(w * 5) * .5; wide(p, .5 + .3 * s); p.lhy = p.rhy = s * .6; happy(p, .6); },
  spin: (p, _t, _a, w) => { p.turn = (w * 7) % PI2; p.y = .1; p.lfy = p.rfy = .1; p.lhx = p.rhx = .95; p.lhy = p.rhy = .3; happy(p, .7); p.lfx = p.rfx = .1; },
  wr: (p, t, _a, w) => { if (t < 1.1) { p.bend = -.1; p.lhx = p.rhx = -.1; p.lhy = p.rhy = .75; p.lhz = p.rhz = .8; p.browY = 1.4; p.brow = -.5; p.lid = 0; p.lowlid = 0; p.mOpen = .9; p.mSmile = -.1; p.mWide = .1; } else { A.celebrate(p, t, 0, w * 1.15); p.mOpen = 1; p.lhy = p.rhy = .95; p.lhx = p.rhx = .4; } },
  cry: (p, _t, _a, w) => { sad(p); p.bend = .85 + sin(w * 9) * .07; p.hip = .48; p.lhx = p.rhx = -.15; p.lhy = p.rhy = .75; p.lhz = p.rhz = .85; p.mOpen = .55 + sin(w * 9) * .2; p.lid = .75; p.lfx = p.rfx = .22; },
  sulk: (p, _t, _a, w) => { sad(p); breathe(p, w); p.bend = .55; p.lhy = p.rhy = -.9; p.lhx = p.rhx = .15; p.rfz = .1 + Math.max(0, sin(w * 2.4)) * .12; p.rfp = -.3; },
  fall: (p, t) => { const k = ease(t * 2.4), b = Math.abs(sin(t * 9)) * Math.exp(-t * 3) * .2; p.lean = -1.45 * k; p.hip = .7 - .42 * k + b; p.z = -.3 * k; p.lfy = p.rfy = .5 * k + sin(t * 14) * .08 * k; p.lfz = p.rfz = .55 * k; p.lfp = p.rfp = -1.2 * k; p.lhx = p.rhx = .95; p.lhy = p.rhy = .3; p.mOpen = .8; p.mSmile = -.5; p.browY = 1; p.brow = -.6; p.lid = 0; p.bend = -.2; },
  injury: (p, _t, _a, w) => { const h = Math.abs(sin(w * 7)); p.y = h * .16; p.lfy = .34 + h * .1; p.lfz = .15; p.rfy = h * .16; p.lhx = -.35; p.rhx = -.35; p.lhy = p.rhy = .8; p.lhz = p.rhz = .4; p.bend = .3; p.side = .3; p.mTeeth = 1; p.mOpen = .5; p.mSmile = -.6; p.brow = -.7; p.browY = .6; p.lid = .8; p.lowlid = .7; },
  podium: (p, _t, a, w) => { breathe(p, w, 1.5); wide(p, 1); if (a === 1) { p.lhx = .45; p.lhy = .92; p.lhz = .15; p.rhx = .65; p.rhy = .2; p.rhz = .4; p.side = -.16 + sin(w * 3) * .06; happy(p, .85); p.brow = .4; } else if (a === 2) { p.rhx = -.2; p.rhy = .3; p.rhz = .6; p.mSmile = .4; p.lid = .3; } else { p.lhy = .6; p.lhx = .7; p.mSmile = .7; p.browY = .4; } },
  /** a = bar height 0..1 */
  bench: (p, _t, a) => { wide(p, 1); p.lhx = p.rhx = .42; p.lhz = p.rhz = .5; p.lhy = p.rhy = -.15 + a * .95; p.hip = .52 + a * .14; p.brow = .9; p.mTeeth = 1; p.mOpen = .35; p.mWide = .7; p.mSmile = -.2; p.lid = .2; p.lowlid = .5; p.bend = -.06 - a * .1; p.elbow = .2; },
  /** a = curl 0..1 */
  curl: (p, _t, a) => { wide(p, .8); p.bend = a * 2.1 - .15; p.lhy = p.rhy = -.5 + a * .9; p.lhx = p.rhx = .55; p.lhz = p.rhz = .45; p.brow = .8; p.mTeeth = 1; p.mOpen = .2 + a * .2; p.mSmile = -.1; p.mWide = .6; },
  yoga: (p, _t, _a, w) => { breathe(p, w); p.lfy = .32; p.lfx = .06; p.lfz = .1; p.rfx = .03; p.lhx = p.rhx = -.02; p.lhy = p.rhy = .95; p.lhz = .25; p.rhz = .25; p.lid = .85; p.mSmile = .4; p.brow = -.2; },
  grip: (p, _t, _a, w) => { wide(p, .8); p.lhx = p.rhx = -.05; p.lhy = p.rhy = .15 + sin(w * 6) * .05; p.lhz = p.rhz = .75; p.browY = .8; p.brow = -.3; p.lid = 0; p.mOpen = .25; p.mWide = .1; p.mSmile = -.3; },
  meditate: (p, _t, _a, w) => { p.y = .16 + sin(w * 1.4) * .06; p.hip = .4; p.lfx = .24; p.rfx = .24; p.lfy = p.rfy = .22 + sin(w * 1.4) * .06; p.lfz = p.rfz = .34; p.splay = -1.1; p.lhx = p.rhx = .55; p.lhy = p.rhy = -.35; p.lhz = p.rhz = .5; p.lid = 1; p.brow = -.2; p.browY = .3; p.mSmile = .45; p.mWide = .2; p.mSkew = 0; },
  ice: (p, _t, a, w) => { p.hip = .42 - a * .14; p.lhx = p.rhx = -.25; p.lhy = p.rhy = .15; p.lhz = p.rhz = .5; p.side = sin(w * 40) * .035 * (.4 + a); p.mTeeth = 1; p.mOpen = .3; p.mWide = .5; p.browY = 1; p.brow = -.5; p.lid = 0; p.lowlid = .4; p.mSmile = -.4; },
  pick: (p, _t, a, w) => { wide(p, .5); p.bend = .5 + sin(w * 8) * .04 * a; p.lean = .3; p.lhx = p.rhx = .8; p.lhy = p.rhy = .5; p.lhz = p.rhz = .6; p.lid = .6; p.mOpen = .2; p.mTeeth = .8; p.rfz = -.2; },
  shrug: (p, _t, _a, w) => { breathe(p, w); p.lhx = p.rhx = .8; p.lhy = p.rhy = .1; p.lhz = p.rhz = .3; p.browY = .8; p.brow = -.3; p.mSmile = -.2; p.mSkew = .8; p.side = .15; },
  stare: (p, _t, _a, w) => { breathe(p, w); wide(p, .8); p.brow = 1; p.lid = .35; p.lowlid = .4; p.mSmile = -.35; p.mSkew = 0; p.bend = .28; p.lhx = p.rhx = .62; p.lhy = p.rhy = -.35; p.lhz = p.rhz = .35; },
} satisfies Record<string, Anim>;
export type AnimName = keyof typeof A;
export const ANIMS: Record<AnimName, Anim> = A;
