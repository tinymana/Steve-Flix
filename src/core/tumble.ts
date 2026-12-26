import type * as THREE from 'three';
type R = typeof import('@dimforge/rapier3d-compat');
/** Rapier rigid bodies for things that get knocked over. Loads on demand; if it cannot, callers fall back to their own animation. */
export class Tumble {
  private r: R | null = null; private w: InstanceType<R['World']> | null = null; private b = new Map<THREE.Object3D, InstanceType<R['RigidBody']>>(); private acc = 0; private dead = false;
  constructor() { void import('@dimforge/rapier3d-compat').then(async m => { const r = (m as unknown as { default?: R }).default ?? (m as unknown as R); await r.init(); if (this.dead) return; this.r = r; this.w = new r.World({ x: 0, y: -14, z: 0 }); this.w.createCollider(r.ColliderDesc.cuboid(60, .5, 60).setTranslation(0, -.5, 0).setRestitution(.35)); }).catch(() => { /* fall back */ }); }
  has(o: THREE.Object3D) { return this.b.has(o); }
  knock(o: THREE.Object3D, size: [number, number, number], v: [number, number, number]) { if (!this.r || !this.w) return false; const d = this.r.RigidBodyDesc.dynamic().setTranslation(o.position.x, o.position.y + size[1] / 2, o.position.z).setLinvel(...v).setAngvel({ x: 7, y: 2, z: -5 }); const body = this.w.createRigidBody(d); this.w.createCollider(this.r.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2).setRestitution(.4).setFriction(.6), body); o.userData.h = size[1] / 2; this.b.set(o, body); return true; }
  step(dt: number) { if (!this.w) return; this.acc = Math.min(.1, this.acc + dt); while (this.acc >= 1 / 60) { this.w.step(); this.acc -= 1 / 60; } for (const [o, b] of this.b) { const p = b.translation(), q = b.rotation(); o.quaternion.set(q.x, q.y, q.z, q.w); o.position.set(p.x, p.y, p.z); o.translateY(-(o.userData.h as number)); } }
  drop(o: THREE.Object3D) { const b = this.b.get(o); if (b) { this.w?.removeRigidBody(b); this.b.delete(o); } }
  free() { this.dead = true; this.b.clear(); this.w?.free(); this.w = null; }
}
