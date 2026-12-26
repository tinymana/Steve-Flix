import { BALANCE as B } from '../data/balance.ts';
import { SURFACES } from '../data/surfaces.ts';
import { clamp, DEG } from './rng.ts';
import type { BoogerProps, Collider, Conditions, Goal, Launch, Mover, Setup, SimEvent, SimResult, SurfaceId, Vec3 } from './types.ts';

export const boogerRadius = (b: BoogerProps, scale = 1) => 0.17 * b.diameter * scale;

export function moverOffset(m: Mover | undefined, t: number): Vec3 {
  if (!m) return [0, 0, 0];
  const k = Math.sin((t / m.period + (m.phase ?? 0)) * Math.PI * 2) * m.amp;
  return [m.axis[0] * k, m.axis[1] * k, m.axis[2] * k];
}
export const moverYaw = (m: Mover | undefined, t: number) => (m?.spin ?? 0) * t;

export function airDensity(c: Conditions): number {
  if (c.indoor) return 1;
  return 1 - (c.temp - 18) * 0.0032 - (c.humidity - 0.5) * 0.05;
}
export function windAt(c: Conditions, y: number, t: number): [number, number] {
  if (c.indoor) return [c.windX, c.windZ];
  const h = 0.62 + 0.38 * clamp(y / 9);
  const g = 1 + c.gust * (0.32 * Math.sin(t * 1.9) + 0.18 * Math.sin(t * 4.3 + 1));
  return [c.windX * h * g, c.windZ * h * g];
}

const NO_SETUP: Setup = { colliders: [], goals: [] };

/** Fixed-step flight, contact, roll and stick. Pure: same arguments, same result. */
export function simulate(launch: Launch, b: BoogerProps, c: Conditions, setup: Setup = NO_SETUP, t0 = 0, origin: Vec3 = [0, B.releaseHeight, 0]): SimResult {
  const sub = setup.colliders.length || setup.goals.length ? 2 : 1;
  const dt = B.dt, h = dt / sub;
  const maxSteps = Math.ceil(B.maxTime / dt);
  const track = new Float32Array((maxSteps + 1) * 3);
  const r = boogerRadius(b, c.boogerScale ?? 1);
  const k = B.air.k * b.drag * b.diameter ** 2 / b.mass * airDensity(c) * (c.boogerScale ?? 1) ** 2;
  const g = B.gravity * c.gravity;
  const elastic = clamp(b.elasticity * (c.elasticityScale ?? 1), 0, 1.4);
  let [x, y, z] = origin; let [vx, vy, vz] = launch.vel; let [sx, sy, sz] = launch.spin;
  const events: SimEvent[] = []; const goals: SimResult['goals'] = []; const got = new Set<number>();
  let first: Vec3 | null = null, firstT = 0, apex = y, steps = 0, grounded = false, bounces = 0;
  let end: SimResult['end'] | null = null; let integrity = b.integrity;
  track.set([x, y, z], 0);
  const push = (type: SimEvent['type'], t: number, speed: number, surface: SurfaceId, index?: number) =>
    events.push({ t, type, pos: [x, y, z], speed, surface, ...(index === undefined ? {} : { index }) });
  if (launch.shattered) push('shatter', 0, launch.speed, 'tile');

  /** Resolve a contact with normal n. Returns true if the projectile stopped there. */
  const contact = (nx: number, ny: number, nz: number, sid: SurfaceId, t: number, isGround: boolean): boolean => {
    const S = SURFACES[sid];
    const vn = vx * nx + vy * ny + vz * nz; if (vn >= 0) return false;
    const speed = Math.hypot(vx, vy, vz), imp = -vn;
    if (isGround && !first) { first = [x, 0, z]; firstT = t; }
    const adhesion = b.stickiness * (0.45 + 0.75 * b.moisture) * S.stick;
    if (sid === 'glue' || adhesion * 13 > imp + 2.4 + elastic * 5) { push(sid === 'water' ? 'splash' : 'stick', t, imp, sid); end = 'stuck'; return true; }
    if (sid === 'water') { push('splash', t, imp, sid); end = 'stuck'; return true; }
    integrity -= Math.max(0, (imp - 14) / 46) * (1.1 - elastic) * 0.55;
    if (integrity < 0.06) { push('shatter', t, imp, sid); end = 'shattered'; return true; }
    const e = clamp((0.14 + 0.72 * elastic) * S.bounce * (1 - 0.45 * b.moisture), 0, sid === 'trampoline' ? 1.12 : 0.9);
    const keep = 1 - clamp(S.grip * (0.6 + 0.8 * b.friction) + adhesion * 0.16, 0, 0.95);
    const tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz;
    const up = sid === 'trampoline' ? Math.max(imp * e, 9) : imp * e;
    vx = tx * keep + nx * up; vy = ty * keep + ny * up; vz = tz * keep + nz * up;
    sx *= 0.6; sy *= 0.6; sz *= 0.6; bounces++;
    if (imp > 0.7) push(isGround ? 'bounce' : 'wall', t, imp, sid);
    return false;
  };

  for (let i = 1; i <= maxSteps && !end; i++) {
    for (let q = 0; q < sub && !end; q++) {
      const t = ((i - 1) + (q + 1) / sub) * dt, world = t0 + t;
      if (grounded) {
        const S = SURFACES[c.surface], sp = Math.hypot(vx, vz);
        const dec = S.roll * (0.35 + 0.75 * b.friction + 1.4 * b.stickiness * b.moisture) * c.gravity;
        if (sp <= dec * h || sp < 0.05) { vx = vz = 0; push('rest', t, 0, c.surface); end = 'rest'; break; }
        vx -= vx / sp * dec * h; vz -= vz / sp * dec * h; x += vx * h; z += vz * h;
      } else {
        const [wx, wz] = windAt(c, y, world);
        const rx = vx - wx, ry = vy, rz = vz - wz, rs = Math.hypot(rx, ry, rz), m = B.air.magnus / b.mass;
        let ax = -k * rs * rx + m * (sy * rz - sz * ry);
        let ay = -g - k * rs * ry + m * (sz * rx - sx * rz);
        let az = -k * rs * rz + m * (sx * ry - sy * rx);
        for (const col of setup.colliders) if (col.type === 'fan'
          && Math.abs(x - col.pos[0]) < col.size[0] / 2 && Math.abs(y - col.pos[1]) < col.size[1] / 2 && Math.abs(z - col.pos[2]) < col.size[2] / 2) { ax += col.push[0]; ay += col.push[1]; az += col.push[2]; }
        vx += ax * h; vy += ay * h; vz += az * h;
        x += vx * h; y += vy * h; z += vz * h;
        const d = 1 - B.air.spinDecay * h; sx *= d; sy *= d; sz *= d;
        if (y > apex) apex = y;
      }
      for (const col of setup.colliders) { const n = hit(col, x, y, z, r, world); if (n) { x += n[0] * n[3]; y += n[1] * n[3]; z += n[2] * n[3]; if (contact(n[0], n[1], n[2], n[4], t, false)) break; grounded = false; } }
      if (end) break;
      for (let gi = 0; gi < setup.goals.length; gi++) {
        if (got.has(gi)) continue;
        const goal = setup.goals[gi]!; const res = goalHit(goal, x, y, z, vx, vy, vz, r, h, world);
        if (res >= 0) {
          got.add(gi); goals.push({ index: gi, t, accuracy: res }); push(goal.type === 'hoop' ? 'hoop' : 'goal', t, Math.hypot(vx, vy, vz), c.surface, gi);
          if (goal.type === 'bin' || goal.type === 'stick') { end = 'goal'; break; }
        } else if (res === -2) { // rattled off the rim
          const o = moverOffset(goal.move, world); const dx = x - goal.pos[0] - o[0], dz = z - goal.pos[2] - o[2], dl = Math.hypot(dx, dz) || 1;
          const side = dl > (goal as { r: number }).r ? 1 : -1; contact(dx / dl * side, 0, dz / dl * side, 'metal', t, false);
        }
      }
      if (end) break;
      if (!grounded && y <= r) {
        y = r; const before = -vy; const wasFirst: boolean = first === null;
        if (contact(0, 1, 0, c.surface, t, true)) break;
        if (vy < 0.55 && before < 3) { vy = 0; grounded = true; }
        if (wasFirst) for (let gi = 0; gi < setup.goals.length; gi++) { const gl = setup.goals[gi]!; if (gl.type === 'disc' && !got.has(gi)) {
          const o = moverOffset(gl.move, world), dd = Math.hypot(x - gl.pos[0] - o[0], z - gl.pos[2] - o[2]);
          if (dd <= gl.r) { got.add(gi); goals.push({ index: gi, t, accuracy: 1 - dd / gl.r }); push('goal', t, before, c.surface, gi); } } }
      }
      if (Math.abs(x) > 120 || z > 420 || z < -60) { push('out', t, 0, c.surface); end = 'out'; }
    }
    steps = i; track.set([x, y, z], i * 3);
  }
  const f = first as Vec3 | null;
  const official = f ? Math.max(0, f[2] <= 0 ? 0 : Math.hypot(f[0], f[2])) : 0;
  const ang = f ? Math.abs(Math.atan2(f[0], f[2])) / DEG : 90;
  return {
    track: track.slice(0, (steps + 1) * 3), steps, dt, events, first: f, firstT, official,
    total: Math.max(official, z > 0 ? Math.hypot(x, z) : 0), apex, legal: !!f && f[2] > 0 && ang <= B.sector, goals, end: end ?? 'rest',
  };
}

type Hit = [number, number, number, number, SurfaceId];
function hit(col: Collider, x: number, y: number, z: number, r: number, t: number): Hit | null {
  if (col.type === 'fan') return null;
  const o = moverOffset(col.move, t); const px = x - col.pos[0] - o[0], py = y - col.pos[1] - o[1], pz = z - col.pos[2] - o[2];
  if (col.type === 'ball') {
    const d = Math.hypot(px, py, pz); if (d >= r + col.r || d === 0) return null;
    return [px / d, py / d, pz / d, r + col.r - d, col.surface];
  }
  const yaw = (col.yaw ?? 0) * DEG + moverYaw(col.move, t), tilt = (col.tilt ?? 0) * DEG;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
  // world -> yaw frame -> tilt frame (tilt about local x)
  const ax = px * cy - pz * sy, az = px * sy + pz * cy;
  const ly = py * ct + az * st, lz = -py * st + az * ct, lx = ax;
  const hx = col.size[0] / 2, hy = col.size[1] / 2, hz = col.size[2] / 2;
  const qx = clamp(lx, -hx, hx), qy = clamp(ly, -hy, hy), qz = clamp(lz, -hz, hz);
  let nx = lx - qx, ny = ly - qy, nz = lz - qz, d = Math.hypot(nx, ny, nz), depth: number;
  if (d > r) return null;
  if (d > 1e-6) { nx /= d; ny /= d; nz /= d; depth = r - d; }
  else { // center inside: leave by the nearest face
    const dx = hx - Math.abs(lx), dy = hy - Math.abs(ly), dz = hz - Math.abs(lz), m = Math.min(dx, dy, dz);
    nx = ny = nz = 0; if (m === dx) nx = Math.sign(lx) || 1; else if (m === dy) ny = Math.sign(ly) || 1; else nz = Math.sign(lz) || 1; depth = m + r;
  }
  const wy = ny * ct - nz * st, wz = ny * st + nz * ct;
  return [nx * cy + wz * sy, wy, -nx * sy + wz * cy, depth, col.surface];
}

/** -1 miss, -2 rim, otherwise accuracy 0..1 */
function goalHit(g: Goal, x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, h: number, t: number): number {
  const o = moverOffset(g.move, t), dx = x - g.pos[0] - o[0], dy = y - g.pos[1] - o[1], dz = z - g.pos[2] - o[2];
  if (g.type === 'bin') {
    const d = Math.hypot(dx, dz);
    if (d < g.r && dy < g.h && dy > g.h - 0.5 && vy < 0) return 1 - d / g.r;
    if (d < g.r + r && d > g.r - r * 0.4 && dy < g.h && dy > 0) return -2;
    return -1;
  }
  if (g.type === 'hoop') {
    const yaw = (g.yaw ?? 0) * DEG, nx = Math.sin(yaw), nz = Math.cos(yaw);
    const s1 = dx * nx + dz * nz, s0 = s1 - (vx * nx + vz * nz) * h;
    if ((s0 < 0) === (s1 < 0)) return -1;
    const d = Math.hypot(dx - nx * s1, dy, dz - nz * s1);
    return d < g.r ? 1 - d / g.r : -1;
  }
  if (g.type === 'stick') {
    const yaw = (g.yaw ?? 0) * DEG, lx = dx * Math.cos(yaw) - dz * Math.sin(yaw), lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (Math.abs(lx) < g.size[0] / 2 + r && Math.abs(dy) < g.size[1] / 2 + r && Math.abs(lz) < g.size[2] / 2 + r) return 1 - Math.min(1, Math.hypot(lx, dy) / (Math.max(g.size[0], g.size[1]) / 2 + r));
  }
  return -1;
}
