import * as THREE from 'three';
import type { Look } from '../data/athletes.ts';
import { clamp } from '../sim/rng.ts';
import { canvas, label, mesh as meshTex, shade, skinBump, terry, tex } from './textures.ts';
import { ANIMS, REST, type AnimName, type Pose } from './anims.ts';

const BONES = 8, LEN = 1.62, V = THREE.Vector3;
let shared: { skin: THREE.Texture; terry: THREE.Texture; mesh: THREE.Texture } | null = null;
const maps = () => (shared ??= { skin: skinBump(), terry: terry(), mesh: meshTex() });
const std = (color: string, rough = .6, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
/** Warm light bleeding around the edges, so skin reads as skin and not clay. */
export { rim as rimMat };
function rim(m: THREE.MeshStandardMaterial, color: string, k = .5) {
  m.onBeforeCompile = s => { s.uniforms.rimC = { value: new THREE.Color(color).multiplyScalar(k) }; s.fragmentShader = 'uniform vec3 rimC;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rimF = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.6); totalEmissiveRadiance += rimC * rimF;'); }; m.customProgramCacheKey = () => 'rim'; return m;
}

class Limb {
  mesh: THREE.SkinnedMesh; b0 = new THREE.Bone(); b1 = new THREE.Bone(); end = new THREE.Object3D(); q1 = new THREE.Quaternion();
  l1: number; l2: number;
  constructor(l1: number, l2: number, radius: (t: number) => number, color: (t: number) => string, mat: THREE.Material) {
    this.l1 = l1; this.l2 = l2; const L = l1 + l2, R = 22, S = 14, pos: number[] = [], col: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], uv: number[] = [];
    for (let i = 0; i <= R; i++) { const t = i / R, y = -t * L, r = radius(t), c = new THREE.Color(color(t)); const w = clamp((t * L - l1) / .13 + .5);
      for (let j = 0; j <= S; j++) { const a = j / S * Math.PI * 2; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); col.push(c.r, c.g, c.b); si.push(0, 1, 0, 0); sw.push(1 - w, w, 0, 0); uv.push(j / S, t); } }
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
    this.mesh = new THREE.SkinnedMesh(g, mat); this.b1.position.y = -l1; this.end.position.y = -l2; this.b0.add(this.b1); this.b1.add(this.end); this.mesh.add(this.b0); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton([this.b0, this.b1])); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
  }
  private static down = new V(0, -1, 0);
  /** Two-bone reach: root at `from`, tip at `to`, elbow or knee bending toward `pole`. */
  reach(from: THREE.Vector3, to: THREE.Vector3, pole: THREE.Vector3) {
    const d = to.clone().sub(from); let D = d.length(); const max = (this.l1 + this.l2) * .995; if (D > max) { d.multiplyScalar(max / D); D = max; } if (D < .08) { d.set(0, -.08, 0); D = .08; }
    const dir = d.clone().normalize(); const a = clamp((this.l1 ** 2 + D * D - this.l2 ** 2) / (2 * this.l1 * D), -1, 1); const ang = Math.acos(a);
    const side = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (side.lengthSq() < 1e-5) side.set(0, 0, 1); side.normalize();
    const mid = dir.clone().multiplyScalar(Math.cos(ang) * this.l1).addScaledVector(side, Math.sin(ang) * this.l1); const lower = d.sub(mid).normalize();
    this.mesh.position.copy(from); this.b0.quaternion.setFromUnitVectors(Limb.down, mid.normalize()); this.q1.setFromUnitVectors(Limb.down, lower); this.b1.quaternion.copy(this.b0.quaternion).invert().multiply(this.q1);
  }
}

export class FingerRig {
  root = new THREE.Group(); body = new THREE.Group(); tip = new THREE.Object3D(); handL = new THREE.Group(); handR = new THREE.Group(); chest = new THREE.Object3D();
  look: Look; pose: Pose = { ...REST }; target: Pose = { ...REST }; anim: AnimName = 'idle'; t = 0; time = Math.random() * 9; arg = 0; rate = 9; shake = 0; strain = 0;
  private bones: THREE.Bone[] = []; private skel!: THREE.Skeleton; private bendV = 0; private sideV = 0;
  private arms!: [Limb, Limb]; private legs!: [Limb, Limb]; private shoulders!: [THREE.Vector3, THREE.Vector3]; private feet: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()]; private cuffs!: [THREE.Mesh, THREE.Mesh]; private pointer!: THREE.Object3D;
  private eyes: { ball: THREE.Group; iris: THREE.Object3D; lid: THREE.Object3D; low: THREE.Object3D; brow: THREE.Object3D; side: number }[] = []; private mouthC!: HTMLCanvasElement; private mouthT!: THREE.CanvasTexture; private mouthKey = ''; private blink = 2; private g: number; private m: number; private S: number; private skinMat!: THREE.MeshStandardMaterial;
  medal: THREE.Group; private lookAtT: THREE.Vector3 | null = null;

  constructor(look: Look) {
    this.look = look; this.g = look.girth; this.m = look.muscle; this.S = look.height; this.root.add(this.body); this.build(); this.medal = this.makeMedal('#ffc928'); this.medal.visible = false; this.update(0.016);
  }
  dispose() { this.root.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); const mm = m.material; for (const x of Array.isArray(mm) ? mm : [mm]) x.dispose(); } }); this.mouthT.dispose(); this.root.removeFromParent(); }

  /** Radius of the finger at t (0 base, 1 tip). */
  private rad(t: number) {
    const b = .292 * this.g * (1 + .07 * this.m); const j = (c: number, w: number, k: number) => k * Math.exp(-(((t - c) / w) ** 2));
    let r = b * (.97 + j(.05, .16, .07 + .12 * this.m) + j(.31, .09, .035) + j(.5, .12, .045) + j(.68, .07, .03) - j(.41, .05, .02) - .11 * clamp((t - .6) / .4)); const rc = .2 * Math.min(1.5, this.g); const s = clamp((t - (1 - rc)) / rc); r *= Math.pow(Math.max(0, 1 - s ** 2.3), .5); return r;
  }
  private at(t: number, a: number, off = 0): THREE.Vector3 { const r = this.rad(clamp(t, 0, 1)) + off; const flat = Math.cos(a) > 0 ? .95 : 1; return new V(Math.sin(a) * r, t * LEN * this.S, Math.cos(a) * r * flat); }
  /** A sheet of geometry wrapped on the finger and skinned to the same bones, so clothes and face bend with it. */
  private wrap(nu: number, nv: number, f: (u: number, v: number) => { t: number; a: number; off: number }, mat: THREE.Material, color?: (u: number, v: number) => THREE.Color): THREE.SkinnedMesh {
    const pos: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], col: number[] = [];
    for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) { const u = j / nu, v = i / nv, q = f(u, v), p = this.at(q.t, q.a, q.off); if (q.t >= 1) p.y = LEN * this.S + q.off; pos.push(p.x, p.y, p.z); uv.push(u, v); const b = clamp(q.t, 0, 1) * BONES - .5, b0 = clamp(Math.floor(b), 0, BONES - 1), b1 = Math.min(BONES - 1, b0 + 1), w = b < 0 ? 0 : clamp(b - b0); si.push(b0, b1, 0, 0); sw.push(1 - w, w, 0, 0); if (color) { const c = color(u, v); col.push(c.r, c.g, c.b); } }
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    // weld the seam normals of closed sheets
    if (Math.abs(f(0, .5).a - f(1, .5).a) > 6.2) { const n = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i <= nv; i++) { const a = i * (nu + 1), b = a + nu; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } }
    const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.body.add(m); m.bind(this.skel, new THREE.Matrix4()); return m;
  }
  private pin(o: THREE.Object3D, bone: number, p: THREE.Vector3) { o.position.copy(p).sub(new V(0, bone / BONES * LEN * this.S, 0)); this.bones[bone]!.add(o); return o; }

  private build() {
    const L = this.look, T = maps(), g = this.g, S = this.S, full = Math.PI * 2; const seg = LEN * S / BONES;
    for (let i = 0; i < BONES; i++) { const b = new THREE.Bone(); if (i) { b.position.y = seg; this.bones[i - 1]!.add(b); } this.bones.push(b); } this.body.add(this.bones[0]!); this.body.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.bones);
    const base = new THREE.Color(L.skin), red = new THREE.Color(shade(L.skin, -.12)).lerp(new THREE.Color('#e2603f'), .3), pale = new THREE.Color(shade(L.skin, .16));
    this.skinMat = rim(std('#ffffff', .56, { vertexColors: true, bumpMap: T.skin, bumpScale: 1.5 }), shade(L.skin, .1), .42);
    const tint = (t: number) => { const c = base.clone(); const j = (x: number, w: number) => Math.exp(-(((t - x) / w) ** 2)); c.lerp(red, clamp(.55 * j(.31, .07) + .4 * j(.68, .05) + .3 * j(1, .16))); c.lerp(pale, .35 * j(.5, .12)); return c; };
    this.wrap(40, 64, (u, v) => ({ t: v, a: (u - .5) * full, off: 0 }), this.skinMat, (_, v) => tint(v));
    // nail, sitting in its bed
    const nw = (v: number) => .84 * Math.pow(Math.max(0, 1 - Math.abs(2 * v - 1) ** 3.4), 1 / 2.6);
    this.wrap(16, 14, (u, v) => ({ t: .784 + v * .192, a: (u * 2 - 1) * (nw(v) * 1.16), off: .004 + .010 * (1 - (u * 2 - 1) ** 4) }), rim(std(shade(L.skin, -.2), .7), L.skin, .2));
    this.wrap(16, 16, (u, v) => ({ t: .795 + v * .172, a: (u * 2 - 1) * nw(v), off: .012 + .017 * (1 - (u * 2 - 1) ** 4) * Math.min(1, v * 5 + .2) }), new THREE.MeshPhysicalMaterial({ color: L.nail, roughness: .25, clearcoat: 1, clearcoatRoughness: .1, map: this.nailTex(), side: 2 }));
    // sweatband
    if (L.hat !== 'crown') this.wrap(40, 10, (u, v) => ({ t: .705 + v * .078, a: (u - .5) * full, off: .012 + .055 * Math.pow(Math.sin(v * Math.PI), .5) }), std(L.band, .95, { bumpMap: T.terry, bumpScale: 5 }));
    // tank top: scooped neck, straps, armholes
    const sm = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); }; const top = (a: number) => { const q = Math.abs(a); const front = .185 + .115 * sm(q / 1.02), back = .255 + .045 * sm((Math.PI - q) / .8); return (q < 1.5 ? front : back) - .175 * Math.exp(-(((q - 1.62) / .36) ** 4)); };
    this.wrap(64, 14, (u, v) => { const a = (u - .5) * full; return { t: -.02 + v * (top(a) + .02), a, off: .026 + .01 * Math.sin(v * 9 + a * 3) * (1 - v) }; }, std(L.top, .85, { bumpMap: T.mesh, bumpScale: 2, side: 2 }));
    this.wrap(72, 4, (u, v) => { const a = (u - .5) * full; return { t: top(a) - .012 + v * .024, a, off: .022 + .018 * Math.sin(v * Math.PI) }; }, std(L.trim, .8, { side: 2 }));
    this.pin(this.chest, 1, this.at(.2, 0, .06));
    // mouth patch
    this.mouthC = canvas(256, 160, () => {}); this.mouthT = tex(this.mouthC); this.mouthT.wrapS = this.mouthT.wrapT = THREE.ClampToEdgeWrapping; this.mouthT.generateMipmaps = false; this.mouthT.minFilter = THREE.LinearFilter;
    const ms = Math.min(1.25, 1 / Math.sqrt(g) + .15); this.wrap(20, 12, (u, v) => ({ t: .392 + v * .165, a: (u - .5) * 1.7 * ms, off: .0045 }), new THREE.MeshStandardMaterial({ map: this.mouthT, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })).castShadow = false;
    if (L.tattoo) { const c = { mom: ['MOM', '#b01c2c'], flame: ['♨♨', '#e2561a'], tribal: ['≋≋≋', '#1a2230'], one: ['#1', '#1c2f66'] }[L.tattoo] as [string, string]; this.wrap(10, 8, (u, v) => ({ t: .39 + v * .1, a: 1.05 + (u - .5) * .8, off: .004 }), new THREE.MeshStandardMaterial({ map: label(c[0], { fg: c[1], w: 256, h: 128 }), transparent: true, opacity: .8, roughness: .6, polygonOffset: true, polygonOffsetFactor: -1 })); }
    this.buildFace(); this.buildLimbs(); this.buildExtras(); this.pin(this.tip, BONES - 1, new V(0, LEN * S, .05));
  }
  private nailTex() { return tex(canvas(128, 128, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.globalAlpha = .1; for (let x = 4; x < 128; x += 7) { g.fillStyle = x % 2 ? '#b77' : '#fff'; g.fillRect(x, 0, 2, 128); } g.globalAlpha = .8; const gr = g.createLinearGradient(0, 0, 0, 22); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 22); })); }
  private buildFace() {
    const L = this.look, g = this.g, r = .118 * Math.pow(g, .4) * (g < .8 ? 1.05 : 1), dark = rim(std(L.brow, .9), L.brow, .2);
    const iris = tex(canvas(128, 128, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); }), 1);
    for (const side of [-1, 1]) {
      const a = side * Math.asin(Math.min(.6, r * 1.03 / this.rad(.6))); const p = this.at(.602, a, -r * .28); const ball = new THREE.Group(); this.pin(ball, 4, p); ball.rotation.y = a * .45;
      ball.add(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#fdfbf6', roughness: .18, clearcoat: 1 })));
      const ir = new THREE.Group(); const cap = (ang: number, k: number, col: string) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * k, 24, 8, 0, full2, 0, ang), new THREE.MeshPhysicalMaterial({ color: col, roughness: .15, clearcoat: 1 })); m.rotation.x = Math.PI / 2; return m; };
      ir.add(cap(.5, 1.012, '#4a2412'), cap(.43, 1.02, '#8a4a20'), cap(.25, 1.03, '#120805')); const gl = new THREE.Mesh(new THREE.SphereGeometry(r * .11, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' })); gl.position.set(-r * .2, r * .26, r * .98); ir.add(gl); ball.add(ir);
      const lidM = rim(std(shade(L.skin, -.05), .6, { side: 2 }), L.skin, .3); const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.07, 24, 14, 0, Math.PI), lidM); lid.rotation.order = 'XYZ'; const low = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 24, 14, 0, Math.PI), lidM); ball.add(lid, low);
      const bg = new THREE.CapsuleGeometry(.03 * (L.browThick ?? 1) * Math.pow(g, .3), r * 1.7, 6, 14); bg.rotateZ(Math.PI / 2); const bp = bg.attributes.position!; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), n = x / (r * 1.1); const inner = 1 - .35 * n * side; bp.setY(i, bp.getY(i) * inner - n * n * .022); bp.setZ(i, bp.getZ(i) * .8 - n * n * .03); } bg.computeVertexNormals();
      const brow = new THREE.Mesh(bg, dark); brow.castShadow = true; this.pin(brow, 4, this.at(.602, a * 1.05, r * .5)); brow.userData.y = brow.position.y + r * 1.02; brow.userData.z = brow.position.z; brow.userData.x = brow.position.x; brow.rotation.y = a * .8;
      this.eyes.push({ ball, iris: ir, lid, low, brow, side });
    } iris.dispose();
  }
  private buildLimbs() {
    const L = this.look, m = this.m, g = Math.pow(this.g, .85), S = this.S, mat = rim(std('#ffffff', .58, { vertexColors: true, bumpMap: maps().skin, bumpScale: 1.2 }), L.skin, .36);
    const arm = (t: number) => g * ((.047 + .02 * m) + (.004 + .062 * m) * Math.exp(-(((t - .27) / .15) ** 2)) + (.007 + .034 * m) * Math.exp(-(((t - .68) / .14) ** 2)) + (.012 + .05 * m) * Math.exp(-((t / .12) ** 2)) - .008 * t);
    const skin2 = (t: number) => (t > .9 ? shade(L.skin, -.03) : L.skin); const al = .275 * (.7 + .3 * g) * S; this.arms = [new Limb(al, al * .95, arm, skin2, mat), new Limb(al, al * .95, arm, skin2, mat)];
    const leg = (t: number) => { const s = t > .72 ? .016 : 0; return g * ((.073 + .026 * m) + (.012 + .026 * m) * Math.exp(-(((t - .66) / .13) ** 2)) + .008 * Math.exp(-(((t - .5) / .06) ** 2))) + s; };
    const sock = (t: number) => (t > .72 ? ((t > .77 && t < .805) || (t > .83 && t < .865) ? L.trim : '#f4f0e6') : L.skin); const ll = .35 * S * (.8 + .2 * g); this.legs = [new Limb(ll, ll, leg, sock, mat), new Limb(ll, ll, leg, sock, mat)];
    this.shoulders = [this.at(.175, -Math.PI / 2, -.03 * g), this.at(.175, Math.PI / 2, -.03 * g)]; for (const l of [...this.arms, ...this.legs]) this.root.add(l.mesh);
    // shorts: a seat plus two flared legs that follow the thighs
    const cloth = std(L.shorts, .8, { side: 2 }); const seat = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), cloth); seat.scale.set(this.rad(.02) * 1.18, .2 * S, this.rad(.02) * 1.17); seat.position.y = .0; seat.castShadow = true; this.body.add(seat);
    const band = new THREE.Mesh(new THREE.TorusGeometry(this.rad(.04) + .03, .02, 8, 36), std(shade(L.shorts, .08), .8)); band.rotation.x = Math.PI / 2; band.position.y = .055 * S; band.scale.y = .97; this.body.add(band);
    const st = tex(canvas(256, 32, (c) => { c.fillStyle = L.shorts; c.fillRect(0, 0, 256, 32); c.fillStyle = L.stripe; for (const x of [58, 72]) c.fillRect(x, 0, 8, 32); c.fillRect(0, 0, 256, 3); })); const st2 = tex(canvas(256, 32, (c) => { c.fillStyle = L.shorts; c.fillRect(0, 0, 256, 32); c.fillStyle = L.stripe; for (const x of [178, 192]) c.fillRect(x, 0, 8, 32); c.fillRect(0, 0, 256, 3); }));
    const mk = (t: THREE.Texture) => { const pts = [[.1, -.0], [.14, -.05], [.165, -.16], [.178, -.265], [.172, -.268]].map(([x, y]) => new THREE.Vector2(x! * g * 1.08, y! * S * 1.05)); const me = new THREE.Mesh(new THREE.LatheGeometry(pts, 26), new THREE.MeshStandardMaterial({ map: t, roughness: .8, side: 2 })); me.castShadow = true; this.root.add(me); return me; }; this.cuffs = [mk(st2), mk(st)];
    for (const [i, h] of [this.handL, this.handR].entries()) { this.makeHand(h, i ? 1 : -1, g); this.root.add(h); }
    for (const [i, f] of this.feet.entries()) { this.makeShoe(f, i ? 1 : -1, Math.pow(this.g, .6) * (.86 + .14 * S)); this.root.add(f); }
  }
  private makeHand(h: THREE.Group, side: number, g: number) {
    const L = this.look, s = .098 * g * (1 + .12 * this.m), mat = L.glove ? std(L.glove, .45) : rim(std(shade(L.skin, .02), .56), L.skin, .36); const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x * s, y * s, z * s); m.scale.set(sx, sy, sz); m.castShadow = true; h.add(m); return m; };
    const ball = new THREE.SphereGeometry(s, 20, 16); add(ball, 0, -.72, 0, .86, .98, 1.0);
    const fing = new THREE.CapsuleGeometry(s * .27, s * .62, 5, 10); for (let i = 0; i < 4; i++) { const m = add(fing, -side * .55, -1.02 - .0 * i, (i - 1.5) * .46, 1, 1, 1); m.rotation.z = side * .25; const k = add(new THREE.SphereGeometry(s * .29, 10, 8), -side * .1, -1.5 + Math.abs(i - 1.5) * .06, (i - 1.5) * .46); k.name = 'k'; if (i === 3) { m.name = 'idx'; } }
    const th = add(new THREE.CapsuleGeometry(s * .29, s * .55, 5, 10), -side * .72, -.55, .86); th.rotation.x = .9; th.rotation.z = side * .5;
    if (side === 1) { this.pointer = add(new THREE.CapsuleGeometry(s * .31, s * 1.7, 6, 12), 0, -2.1, .66); this.pointer.visible = false; }
  }
  private makeShoe(f: THREE.Group, side: number, k: number) {
    const L = this.look, up = std(L.shoe, .42), white = std('#f3efe6', .55), dark = std(shade(L.shoe, -.35), .6); const outline = (w: number, l: number) => { const s = new THREE.Shape(); s.moveTo(0, -l * .36); s.bezierCurveTo(w * .8, -l * .36, w * .82, -l * .1, w * .78, l * .12); s.bezierCurveTo(w * 1.12, l * .42, w * .8, l * .66, 0, l * .66); s.bezierCurveTo(-w * .98, l * .66, -w * 1.06, l * .4, -w * .74, l * .1); s.bezierCurveTo(-w * .82, -l * .1, -w * .8, -l * .36, 0, -l * .36); return s; };
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; f.add(o); return o; };
    const sole = new THREE.ExtrudeGeometry(outline(.135, .5), { depth: .045, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 3, curveSegments: 14 }); sole.rotateX(Math.PI / 2); add(sole, white, 0, .078, 0);
    // upper: a low dome pulled up at the ankle and rounded at the toe
    const ug = new THREE.SphereGeometry(1, 30, 18, 0, Math.PI * 2, 0, Math.PI / 2); const p = ug.attributes.position!; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const fwd = (z + 1) / 2; const wid = .112 + .032 * Math.sin(fwd * 2.6); const ht = z > .1 ? .125 - .02 * z : .125 + .1 * clamp((.1 - z) / .8); x *= wid; const yy = Math.pow(y, .62) * ht; z = z * .245 + .075; p.setXYZ(i, x, yy, z); } ug.computeVertexNormals(); add(ug, up, 0, .07, 0);
    const toe = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); toe.scale(.13, .062, .1); add(toe, white, 0, .07, .245);
    const cuff = add(new THREE.TorusGeometry(.086, .024, 8, 22), dark, 0, .245, -.075); cuff.rotation.x = Math.PI / 2 - .12; const tongue = add(new THREE.CapsuleGeometry(.05, .07, 4, 10), up, 0, .255, .015); tongue.rotation.x = -.55; tongue.scale.z = .45;
    for (let i = 0; i < 4; i++) { const l = add(new THREE.CapsuleGeometry(.0115, .1, 4, 8), white, 0, .232 - i * .021, .055 + i * .043); l.rotation.set(0, 0, Math.PI / 2 + (i % 2 ? .16 : -.16)); }
    for (const x of [-1, 1]) for (let i = 0; i < 2; i++) { const sG = new THREE.BoxGeometry(.012, .11, .026); const o = add(sG, white, x * (.127 + i * .004), .13, .02 + i * .05); o.rotation.set(-.5, 0, x * .32); }
    f.scale.setScalar(k); f.userData.side = side;
  }
  private buildExtras() {
    const L = this.look, r = this.rad(.6), brow = std(L.brow, .9);
    if (L.stache) { const G = new THREE.Group(); const put = (x: number, y: number, w: number, h: number, rz: number) => { for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), brow); m.scale.set(w, h, .03); m.position.set(s * x, y, -x * x * 1.5); m.rotation.z = -s * rz; m.castShadow = true; G.add(m); } }; if (L.stache === 'pencil') put(.055, 0, .062, .009, .15); if (L.stache === 'chevron') put(.055, 0, .075, .026, .35); if (L.stache === 'walrus') { put(.055, -.01, .08, .042, .5); put(.11, -.05, .045, .035, .9); } if (L.stache === 'handlebar') { put(.055, 0, .075, .022, .1); for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(.035, .009, 6, 14, 4), brow); t.position.set(s * .15, .024, -.04); G.add(t); } } this.pin(G, 4, this.at(.5365, 0, .012)); }
    if (L.shades) { const G = new THREE.Group(), fr = std(L.shades === 'gold' ? '#ffc928' : '#111118', .3, { metalness: L.shades === 'gold' ? .9 : .2 }), ln = new THREE.MeshPhysicalMaterial({ color: L.shades === 'visor' ? '#2bd0ff' : '#0a0d16', roughness: .05, metalness: .5, clearcoat: 1, ...(L.shades === 'round' ? { transparent: true, opacity: .25, color: '#cfe8ff' } : {}) }); if (L.shades === 'visor') { this.wrap(20, 6, (u, v) => ({ t: .558 + v * .085, a: (u - .5) * 2.7, off: .09 + .012 * Math.sin(v * 3.14) }), ln); } else { for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.092, 20, 14), ln); m.scale.set(1.12, L.shades === 'aviator' ? .95 : 1, .3); m.position.set(s * .108, 0, .03); const rg = new THREE.Mesh(new THREE.TorusGeometry(.096, .011, 8, 24), fr); rg.scale.x = 1.12; rg.position.copy(m.position); G.add(m, rg); } const br = new THREE.Mesh(new THREE.CapsuleGeometry(.01, .05), fr); br.rotation.z = Math.PI / 2; br.position.z = .05; G.add(br); this.pin(G, 4, this.at(.602, 0, .07)); } }
    if (L.mask) this.wrap(28, 10, (u, v) => ({ t: .55 + v * .105, a: (u - .5) * 6.28, off: .012 }), std('#15121f', .5, { side: 2 }));
    if (L.chain) { const ch = new THREE.Mesh(new THREE.TorusGeometry(this.rad(.36) + .025, .017, 8, 40), std('#ffc928', .25, { metalness: .95 })); ch.rotation.x = Math.PI / 2 + .28; this.pin(ch, 2, new V(0, .335 * LEN * this.S, .02)); }
    if (L.belt) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .03, 24), std('#ffc928', .25, { metalness: .95 })); b.rotation.x = Math.PI / 2; b.position.set(0, .05, this.rad(.02) + .05); this.body.add(b); }
    if (L.hat === 'top') { const h = new THREE.Group(), m = std('#17171d', .5); const c = new THREE.Mesh(new THREE.CylinderGeometry(.19, .165, .3, 28), m); c.position.y = .16; const br = new THREE.Mesh(new THREE.CylinderGeometry(.29, .29, .025, 32), m); const rb = new THREE.Mesh(new THREE.CylinderGeometry(.172, .17, .05, 28), std(L.band, .6)); rb.position.y = .05; h.add(c, br, rb); h.rotation.x = -.35; this.pin(h, 6, new V(0, .87 * LEN * this.S, -.16)); }
    if (L.hat === 'beret') { const h = new THREE.Mesh(new THREE.SphereGeometry(.24, 24, 14), std('#22223a', .95)); h.scale.set(1.1, .42, 1); h.rotation.set(-.5, 0, .25); this.pin(h, 6, new V(.04, .86 * LEN * this.S, -.13)); }
    if (L.hat === 'crown') { const h = new THREE.Group(), m = std('#ffc928', .22, { metalness: .95 }); const R = this.rad(.74) + .03; const b = new THREE.Mesh(new THREE.CylinderGeometry(R, R * .97, .09, 32, 1, true), std('#ffc928', .22, { metalness: .95, side: 2 })); h.add(b); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const c = new THREE.Mesh(new THREE.ConeGeometry(.05, .13, 6), m); c.position.set(Math.sin(a) * R, .1, Math.cos(a) * R); const j = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8), std(i % 2 ? '#c8202a' : '#8ee61c', .2)); j.position.set(Math.sin(a) * R, .18, Math.cos(a) * R); h.add(c, j); } this.pin(h, 5, new V(0, .74 * LEN * this.S, 0)); }
    void r;
  }
  makeMedal(color: string) {
    const M = new THREE.Group(); const R = this.rad(.3) + .035; const rib = new THREE.Mesh(new THREE.TorusGeometry(R, .022, 6, 36), std('#1f57d6', .7)); rib.scale.z = 2; rib.rotation.x = Math.PI / 2 + .5; rib.position.set(0, .285 * LEN * this.S, .06); const d = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .025, 32), std(color, .25, { metalness: .95 })); d.rotation.x = Math.PI / 2; d.position.set(0, .13 * LEN * this.S, R + .1); d.name = 'disc'; const e = new THREE.Mesh(new THREE.TorusGeometry(.118, .014, 8, 32), std(shade(color, .2), .2, { metalness: 1 })); e.position.copy(d.position); M.add(rib, d, e); M.traverse(o => { o.castShadow = true; }); this.bones[1]!.add(M); M.position.y = -LEN * this.S / BONES; return M;
  }
  setMedal(rank: 0 | 1 | 2 | 3) { this.medal.visible = rank > 0; if (rank) { const c = ['', '#ffc928', '#d5dde6', '#c77b3b'][rank]!; this.medal.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && (m.name === 'disc' || o === this.medal.children[2])) (m.material as THREE.MeshStandardMaterial).color.set(c); }); } }

  play(a: AnimName, rate = 9, arg = 0) { if (this.anim !== a) { this.anim = a; this.t = 0; } this.rate = rate; this.arg = arg; }
  watch(p: THREE.Vector3 | null) { this.lookAtT = p; }

  update(dt: number) {
    this.t += dt; this.time += dt; const T = this.target; Object.assign(T, REST); ANIMS[this.anim](T, this.t, this.arg, this.time);
    const k = 1 - Math.exp(-dt * this.rate), P = this.pose; for (const key in T) { const q = key as keyof Pose; if (q === 'bend' || q === 'side') continue; P[q] += (T[q] - P[q]) * k; }
    // the finger itself is a spring: it overshoots, wobbles and settles
    const stiff = 260, damp = 15; const h = Math.min(dt, .033) / 3; for (let i = 0; i < 3; i++) { this.bendV += ((T.bend - P.bend) * stiff * (this.rate / 9) - this.bendV * damp) * h; P.bend += this.bendV * h; this.sideV += ((T.side - P.side) * stiff - this.sideV * damp) * h; P.side += this.sideV * h; }
    const sh = this.shake; const j = (f: number) => Math.sin(this.time * f) * sh * .02; const S = this.S;
    this.body.position.set(P.x + j(71), P.hip * S + P.y + j(83), P.z); this.body.rotation.set(P.lean, P.turn, P.roll, 'YXZ'); this.body.scale.set(1 / Math.sqrt(P.stretch), P.stretch, 1 / Math.sqrt(P.stretch));
    const W = [.05, .1, .2, .22, .1, .19, .09, .05]; for (let i = 0; i < BONES; i++) this.bones[i]!.rotation.set(P.bend * W[i]! + j(97 + i * 5) * .7, P.twist / BONES, P.side * W[i]!);
    this.root.updateMatrixWorld(true); const inv = this.root.matrixWorld.clone().invert(); const to = (v: THREE.Vector3, o: THREE.Object3D) => v.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv);
    // legs
    const g = Math.pow(this.g, .85); for (const i of [0, 1] as const) { const s = i ? 1 : -1; const hipL = to(new V(s * .13 * g, -.05 * S, 0), this.body); const fx = i ? P.rfx : P.lfx, fy = i ? P.rfy : P.lfy, fz = i ? P.rfz : P.lfz, fp = i ? P.rfp : P.lfp; const foot = new V(s * fx * (.55 + .45 * g) + P.x * .0, fy, fz); const ank = new V(foot.x, foot.y + .2 * Math.pow(this.g, .6), foot.z - .07); this.legs[i].reach(hipL, ank, new V(s * .55, 0, 1)); const F = this.feet[i]; F.position.copy(foot); F.rotation.set(fp, s * P.splay, 0, 'YXZ'); this.cuffs[i].position.copy(hipL); this.cuffs[i].quaternion.copy(this.legs[i].b0.quaternion); }
    // arms: hand targets are given relative to the shoulder in body space
    const armL = this.arms[0].l1 + this.arms[0].l2; const bone = this.bones[1]!; for (const i of [0, 1] as const) { const s = i ? 1 : -1; const loc = this.shoulders[i].clone(); loc.y -= LEN * S / BONES; const sh0 = to(loc, bone); const hx = i ? P.rhx : P.lhx, hy = i ? P.rhy : P.lhy, hz = i ? P.rhz : P.lhz; const off = new V(s * hx, hy, hz).multiplyScalar(armL).applyAxisAngle(new V(0, 1, 0), P.turn); const hand = sh0.clone().add(off); this.arms[i].reach(sh0, hand, new V(s * .8, -.55, -.75 + (i ? P.elbow : P.elbow)).applyAxisAngle(new V(0, 1, 0), P.turn)); const H = i ? this.handR : this.handL; const A = this.arms[i]; H.quaternion.copy(A.q1); H.position.copy(new V(0, -A.l1, 0).applyQuaternion(A.b0.quaternion)).add(new V(0, -A.l2, 0).applyQuaternion(A.q1)).add(sh0); }
    this.pointer.visible = P.point > .5; this.face(dt); void clamp;
  }
  private face(dt: number) {
    const P = this.pose; this.blink -= dt; if (this.blink < -.14) this.blink = 1.6 + Math.random() * 3.5; const b = this.blink < 0 ? 1 : 0; let lx = P.lookX, ly = P.lookY;
    if (this.lookAtT) { const q = this.eyes[0]!.ball.parent!; const l = q.worldToLocal(this.lookAtT.clone()).normalize(); lx = clamp(l.x * 1.1, -.75, .75); ly = clamp(l.y * 1.2, -.5, .75); if (l.z < 0) lx = Math.sign(lx) * .75; }
    for (const e of this.eyes) { e.iris.rotation.set(-ly * .75, lx * .8 - e.ball.rotation.y * .7 - e.side * .06, 0); const c = clamp(Math.max(P.lid, b)); e.lid.rotation.x = -Math.PI / 2 - .85 + c * 1.35; e.low.rotation.x = Math.PI / 2 + 1.0 - (P.lowlid + b * .3) * .75; e.lid.rotation.z = -e.side * P.brow * .28; const u = e.brow.userData as { x: number; y: number; z: number }; e.brow.position.set(u.x - e.side * Math.max(0, P.brow) * .012, u.y + P.browY * .05 - Math.max(0, P.brow) * .024, u.z); e.brow.rotation.z = e.side * (P.brow * .5 + P.browSkew * .25 * e.side); }
    this.drawMouth();
  }
  private drawMouth() {
    const P = this.pose, o = clamp(P.mOpen), s = P.mSmile, w = .32 + .3 * P.mWide, te = clamp(P.mTeeth), q = (n: number) => Math.round(n * 30); const key = [q(o), q(s), q(w), q(te), q(P.mSkew)].join(); if (key === this.mouthKey) return; this.mouthKey = key;
    const g = this.mouthC.getContext('2d')!, W = 256, H = 160; g.clearRect(0, 0, W, H); const cx = W / 2, cy = H * .47, hw = W * w * .82, curve = s * 34, ht = 4 + o * 62, sk = P.mSkew * 14; const L = [cx - hw, cy - curve * .55 + sk], R = [cx + hw, cy - curve * .55 - sk]; const topY = cy + curve * .45 - ht * .22, botY = cy + curve * .75 + ht; const path = () => { g.beginPath(); g.moveTo(L[0]!, L[1]!); g.quadraticCurveTo(cx, topY + curve * .35, R[0]!, R[1]!); g.quadraticCurveTo(cx + hw * .55, botY, cx, botY); g.quadraticCurveTo(cx - hw * .55, botY, L[0]!, L[1]!); g.closePath(); };
    const dark = shade(this.look.skin, -.62); g.lineJoin = g.lineCap = 'round';
    if (o > .06 || te > .3) { path(); g.fillStyle = '#3d0f14'; g.fill(); g.save(); path(); g.clip(); if (o > .3) { g.fillStyle = '#e0616a'; g.beginPath(); g.ellipse(cx, botY + 2, hw * .55, ht * .5, 0, 0, 7); g.fill(); g.fillStyle = '#ec8088'; g.beginPath(); g.ellipse(cx, botY + 4, hw * .4, ht * .32, 0, 0, 7); g.fill(); } g.fillStyle = '#fffdf6'; const th = te > .5 ? H : 12 + ht * .26; if (te > .1 || o > .2) { g.beginPath(); g.moveTo(L[0]!, L[1]! - 30); g.lineTo(R[0]!, R[1]! - 30); g.lineTo(R[0]!, R[1]! + th * .4); g.quadraticCurveTo(cx, topY + curve * .35 + th * 1.35, L[0]!, L[1]! + th * .4); g.fill(); if (te > .5) { g.strokeStyle = 'rgba(120,90,80,.6)'; g.lineWidth = 2.5; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(cx + i * hw / 4.4, 0); g.lineTo(cx + i * hw / 4.4, H); g.stroke(); } g.beginPath(); g.moveTo(L[0]!, (L[1]! + cy + curve * .5 + ht * .4) / 2); g.quadraticCurveTo(cx, cy + curve * .85 + ht * .42, R[0]!, (R[1]! + cy + curve * .5 + ht * .4) / 2); g.stroke(); } } g.restore(); path(); g.strokeStyle = dark; g.lineWidth = 5; g.stroke(); }
    else { g.strokeStyle = dark; g.lineWidth = 7; g.beginPath(); g.moveTo(L[0]!, L[1]!); g.quadraticCurveTo(cx, cy + curve * 1.3, R[0]!, R[1]!); g.stroke(); }
    g.strokeStyle = shade(this.look.skin, -.4); g.lineWidth = 4; for (const [p, d] of [[L, -1], [R, 1]] as const) { g.beginPath(); g.moveTo(p[0]! + d * 2, p[1]! - 8); g.quadraticCurveTo(p[0]! + d * 9, p[1]!, p[0]! + d * 2, p[1]! + 8); g.stroke(); }
    this.mouthT.needsUpdate = true;
  }
}
const full2 = Math.PI * 2;
