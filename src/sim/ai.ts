import { computeLaunch, pitchRange, releaseWindow } from './launch.ts';
import { simulate } from './projectile.ts';
import { Rng, clamp, DEG } from './rng.ts';
import type { AthleteState, BoogerProps, Conditions, FlickInput, Setup, Vec3 } from './types.ts';
import type { EventId } from '../data/events.ts';

const steady = (a: AthleteState): AthleteState => ({ ...a, stats: { ...a.stats, accuracy: 100, grip: 100 }, mods: { ...a.mods, accuracy: 8, grip: 10 } });
/** Where would a clean release go? Used by the aim guide and by rivals planning a shot. */
export function preview(a: AthleteState, b: BoogerProps, c: Conditions, p: { yaw: number; pitch: number; tension: number; curl?: number }, setup?: Setup, t0 = 0) {
  const l = computeLaunch(steady(a), b, { yaw: p.yaw, pitch: p.pitch, tension: p.tension, release: 0, curl: p.curl ?? 0, seed: 7, extraction: 0.7, t0 }, c, 0);
  l.slipped = false; l.shattered = false;
  const sp = l.speed / 1.032; const cy = Math.cos(p.yaw * DEG), sy = Math.sin(p.yaw * DEG), cp = Math.cos(p.pitch * DEG), s = Math.sin(p.pitch * DEG);
  l.vel = [sy * cp * sp, s * sp, cy * cp * sp];
  return simulate(l, b, c, setup, t0);
}
/** Find yaw and tension that land a clean flick on a ground point at a given launch angle. */
export function solveGround(a: AthleteState, b: BoogerProps, c: Conditions, x: number, z: number, pitch: number, y = 0): { yaw: number; tension: number; ok: boolean } {
  let yaw = Math.atan2(x, z) / DEG; const want = Math.hypot(x, z); let tension = 0.6, ok = false;
  for (let it = 0; it < 4; it++) {
    let lo = 0.12, hi = 1.2;
    for (let i = 0; i < 11; i++) {
      tension = (lo + hi) / 2; const r = preview(a, b, c, { yaw, pitch, tension }); let d = r.official;
      if (y > 0) { d = 0; for (let k = r.steps; k > 0; k--) if (r.track[k * 3 + 1]! >= y) { d = Math.hypot(r.track[k * 3]!, r.track[k * 3 + 2]!); break; } }
      if (d < want) lo = tension; else hi = tension;
    }
    const r = preview(a, b, c, { yaw, pitch, tension }); const f = r.first ?? [0, 0, 1] as Vec3;
    yaw += (Math.atan2(x, z) - Math.atan2(f[0], f[2])) / DEG; ok = tension < 1.15;
  }
  return { yaw, tension, ok };
}
export interface AiPlan { yaw: number; pitch: number; tension: number; curl: number }
const cache = new Map<string, number>();
/** Best long-flick angle for this athlete, found with the same physics everyone uses. */
export function bestPitch(a: AthleteState, b: BoogerProps, c: Conditions): number {
  const key = `${Math.round(a.stats.power / 4)}|${Math.round(a.stats.technique / 10)}|${b.mass}|${b.drag}|${Math.round(c.windZ)}|${c.gravity}`;
  const hit = cache.get(key); if (hit !== undefined) return hit;
  let best = 40, bd = 0; for (let p = 32; p <= 48; p += 2) { const d = preview(a, b, c, { yaw: 0, pitch: p, tension: 1 }).official; if (d > bd) { bd = d; best = p; } }
  if (cache.size > 2000) cache.clear(); cache.set(key, best); return best;
}
export function planFor(ev: EventId, a: AthleteState, b: BoogerProps, c: Conditions, setup: Setup, attempt: number, rng: Rng): AiPlan {
  const [, maxP] = pitchRange(a.stats);
  const bold = 1 + clamp((a.stats.grip - 25) / 100, 0, 0.75) * rng.range(0.02, 0.2);
  if (ev === 'high') return { yaw: 0, pitch: Math.min(maxP, 80), tension: bold, curl: 0 };
  if (ev === 'precision' || ev === 'basketball') {
    const bins = ev === 'basketball';
    let gi = Math.min(attempt, setup.goals.length - 1);
    if (bins) { gi = setup.goals.length - 1; while (gi > 0 && !reachable(a, b, c, setup.goals[gi]!.pos)) gi--; }
    const g = setup.goals[gi]!; const pitch = bins ? Math.min(maxP, 58) : 42;
    const s = solveGround(a, b, c, g.pos[0], g.pos[2], pitch, bins && g.type === 'bin' ? g.h : 0);
    return { yaw: s.yaw, pitch, tension: s.tension, curl: 0 };
  }
  const pitch = bestPitch(a, b, c);
  const f = preview(a, b, c, { yaw: 0, pitch, tension: 1 }).first;
  return { yaw: f ? -Math.atan2(f[0], f[2]) / DEG : 0, pitch, tension: ev === 'golden' || ev === 'sync' ? Math.min(bold, 1.04) : bold, curl: 0 };
}
export function reachable(a: AthleteState, b: BoogerProps, c: Conditions, p: Vec3) { return preview(a, b, c, { yaw: 0, pitch: 45, tension: 1 }).official > Math.hypot(p[0], p[2]) * 1.02; }
/** Rivals make the same kinds of mistakes as people: timing, aim and nerve. */
export function aiInput(ev: EventId, a: AthleteState, b: BoogerProps, c: Conditions, setup: Setup, attempt: number, pressure: number, seed: number): FlickInput {
  const r = new Rng(seed); const s = a.stats, w = releaseWindow(a, pressure);
  const p = planFor(ev, a, b, c, setup, attempt, r);
  const nerve = 1 + pressure * (1 - s.focus / 100) * 0.7 + a.fatigue / 220;
  const skill = (s.focus * 0.45 + s.technique * 0.55) / 100;
  let release = r.gauss() * w * (0.92 - 0.5 * skill) * nerve;
  if (r.chance(0.035 * nerve * (1.2 - skill))) release *= 3.2;       // the yips
  const touch = 1 - (s.accuracy * 0.6 + s.technique * 0.4) / 100;
  const ranged = ev === 'precision' || ev === 'basketball';
  return { yaw: p.yaw + r.gauss() * (0.4 + 2.2 * touch), pitch: p.pitch + r.gauss() * (0.5 + 3 * touch), tension: clamp(p.tension + r.gauss() * (ranged ? 0.008 + 0.05 * touch : 0.01 + 0.03 * touch), 0.1, 1.25), release, curl: p.curl, seed: r.int(1, 2 ** 31 - 1), extraction: clamp(s.extraction / 130 + r.range(0.1, 0.35)), t0: r.range(0, 20) };
}
