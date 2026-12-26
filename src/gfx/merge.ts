import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
/** Collects lots of small coloured shapes and bakes them into a few draw calls. */
export class Batch {
  private parts = new Map<string, THREE.BufferGeometry[]>(); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler();
  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], scale: number | [number, number, number] = 1, kind = 'matte') {
    const n = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); const c = new THREE.Color(color), a = new Float32Array(n.attributes.position!.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } n.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const s = typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale); this.m.compose(new THREE.Vector3(...pos), this.q.setFromEuler(this.e.set(...rot)), s); n.applyMatrix4(this.m); (this.parts.get(kind) ?? this.parts.set(kind, []).get(kind)!).push(n); return this;
  }
  box(c: THREE.ColorRepresentation, pos: [number, number, number], size: [number, number, number], rot?: [number, number, number], kind?: string) { return this.add(BOX, c, pos, rot, size, kind); }
  cyl(c: THREE.ColorRepresentation, pos: [number, number, number], r0: number, r1: number, h: number, rot?: [number, number, number], kind?: string, seg = 18) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), c, pos, rot, 1, kind); }
  ball(c: THREE.ColorRepresentation, pos: [number, number, number], r: number | [number, number, number], kind?: string, seg = 18) { return this.add(new THREE.SphereGeometry(1, seg, Math.round(seg * .7)), c, pos, undefined, r, kind); }
  build(parent: THREE.Object3D, shadows = true) {
    const mats: Record<string, () => THREE.Material> = { matte: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 }), gloss: () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .28, clearcoat: .7, clearcoatRoughness: .15 }), metal: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .92 }), glow: () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), glass: () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .05, transparent: true, opacity: .35, clearcoat: 1, side: 2 }), flat: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true }) };
    for (const [k, gs] of this.parts) { const g = mergeGeometries(gs, false); if (!g) continue; for (const x of gs) x.dispose(); const m = new THREE.Mesh(g, (mats[k] ?? mats.matte)!()); m.castShadow = shadows && k !== 'glow' && k !== 'glass'; m.receiveShadow = k !== 'glow'; parent.add(m); } this.parts.clear();
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
