import { BALANCE as B, type Grade } from '../data/balance.ts';
import { Rng, clamp, DEG } from './rng.ts';
import type { AthleteState, BoogerProps, Conditions, FlickInput, Launch, Mods, Stats } from './types.ts';

export const mod = (m: Mods, k: keyof Mods) => m[k] ?? 0;

/** Width of one timing window on the -1..1 gauge. FOCUS widens it, pressure narrows it. */
export function releaseWindow(a: AthleteState, pressure: number): number {
  const f = a.stats.focus / 100, r = B.release;
  return Math.max(0.09, r.windowBase + r.windowFocus * f - r.pressureCost * pressure * (1.15 - f) + mod(a.mods, 'timing') + (a.morale - 50) * 0.0003);
}

export function gradeRelease(err: number, window: number): { grade: Grade; mult: number } {
  const w = Math.abs(err) / window, c = B.release.curve;
  let mult = c[c.length - 1]![1];
  for (let i = 1; i < c.length; i++) if (w <= c[i]![0]) {
    const [x0, y0] = c[i - 1]!, [x1, y1] = c[i]!;
    mult = y0 + (y1 - y0) * (w - x0) / (x1 - x0); break;
  }
  let grade: Grade = 'DISASTROUS';
  for (const [lim, g] of B.release.grades) if (w <= lim) { grade = (g === 'EARLY_LATE' ? (err < 0 ? 'EARLY' : 'LATE') : g) as Grade; break; }
  return { grade, mult };
}

export const pitchRange = (s: Stats): [number, number] => [5, 46 + 34 * s.flexibility / 100];
export const safeTension = 1;

export function slipChance(a: AthleteState, tension: number): number {
  const over = clamp((tension - safeTension) / 0.25);
  const grip = clamp((a.stats.grip + mod(a.mods, 'grip')) / 100, 0, 1.1);
  return clamp(over ** 1.4 * B.launch.slipBase * (1.08 - 0.82 * grip) + a.fatigue / 100 * 0.05 * (1 - a.stats.stamina / 100), 0, 0.9);
}

/** Metres per second leaving the nail for a dead-center release with no wind or scatter. */
export function cleanSpeed(a: AthleteState, b: BoogerProps, tension: number): number {
  const L = B.launch, s = a.stats;
  const t = clamp(tension, 0, L.maxTension);
  const tf = t <= 1 ? t ** L.tensionExp : 1 + (t - 1) * L.overBonus;
  const fat = 1 - L.fatigueLoss * clamp((a.fatigue + mod(a.mods, 'fatigue')) / 100) * (1.1 - 0.75 * s.stamina / 100);
  return (L.baseSpeed + L.speedPerPower * s.power) * tf
    * (L.techniqueFloor + L.techniqueGain * s.technique / 100)
    * (L.flexFloor + L.flexGain * s.flexibility / 100)
    * fat * (1 - 0.18 * a.injury) * (0.99 + 0.0002 * a.morale)
    * b.mass ** -L.massExp * (1 + mod(a.mods, 'speed'));
}

export function computeLaunch(a: AthleteState, b: BoogerProps, input: FlickInput, c: Conditions, pressure = 0): Launch {
  const L = B.launch, s = a.stats, rng = new Rng(input.seed);
  const window = releaseWindow(a, pressure);
  const { grade, mult } = gradeRelease(input.release, window);
  const over = clamp((input.tension - 1) / 0.25);
  const chance = slipChance(a, input.tension);
  const slipped = rng.next() < chance;
  const quality = 0.975 + 0.035 * clamp(input.extraction);
  let speed = cleanSpeed(a, b, input.tension) * mult * quality * (c.launchScale ?? 1);

  const acc = clamp((s.accuracy + mod(a.mods, 'accuracy')) / 100, 0, 1.08);
  const scatter = (1.1 - acc) * (1 + over * 0.9) * (1 + a.fatigue / 250) * (0.8 + 0.4 * Math.abs(b.spin - 1) + 0.2);
  const pull = clamp(input.release / window, -4, 4);
  const pullDeg = Math.abs(pull) < 0.38 ? 0 : (pull - Math.sign(pull) * 0.38) * L.releaseYaw * (1.15 - 0.6 * acc);
  let yaw = input.yaw + rng.gauss() * L.yawNoise * scatter + pullDeg;
  let pitch = input.pitch + rng.gauss() * L.pitchNoise * scatter;
  if (slipped) { speed *= rng.range(0.35, 0.6); yaw += rng.range(-22, 22); pitch += rng.range(-14, 20); }

  // Fragile specimens cannot take the acceleration.
  const stress = (speed / 46) ** 2 * (0.75 + 0.7 * over) * (1.15 - 0.3 * clamp(input.extraction));
  const shattered = stress > b.integrity * 1.35 + 0.12;
  if (shattered) speed *= 0.3;

  pitch = clamp(pitch, 1, 89);
  const cy = Math.cos(yaw * DEG), sy = Math.sin(yaw * DEG), cp = Math.cos(pitch * DEG), sp = Math.sin(pitch * DEG);
  const back = (10 + 16 * s.technique / 100) * b.spin * (1 + mod(a.mods, 'spin'));
  const side = input.curl * (22 + 30 * s.technique / 100) * b.spin * (1 + mod(a.mods, 'spin'));
  return {
    grade, window, err: input.release, mult, speed, yaw, pitch, slipped, shattered, slipChance: chance,
    vel: [sy * cp * speed, sp * speed, cy * cp * speed],
    spin: [-back * cy, side, back * sy],
  };
}
