import * as THREE from 'three';
import type { Booger } from '../data/boogers.ts';
import { Rng, hash } from '../sim/rng.ts';
import { boogerRadius } from '../sim/projectile.ts';
/** Glossy cartoon slime. Bright rim and inner glow fake the light passing through it. */
export function boogerMesh(b: Booger, scale = 1, detail = 4): THREE.Group {
  const G = new THREE.Group(), R = boogerRadius(b) * 1.18 * scale, r = new Rng(hash(b.id)); const g = new THREE.IcosahedronGeometry(1, detail * 4); const p = g.attributes.position!; const v = new THREE.Vector3();
  const lumps = Array.from({ length: b.shape === 'crust' ? 16 : 6 }, () => ({ d: new THREE.Vector3(r.range(-1, 1), r.range(-.6, 1), r.range(-1, 1)).normalize(), k: r.range(.14, .32), w: r.range(.35, .75) }));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let k = 1; if (b.shape === 'blob' || b.shape === 'double') for (const l of lumps) k += l.k * Math.exp(-((1 - v.dot(l.d)) / (l.w * .5)) * 2); if (b.shape === 'crust') for (const l of lumps) k += (l.k - .2) * 1.2 * (v.dot(l.d) > .78 ? 1 : 0); if (b.shape === 'star') k += .28 * Math.pow(Math.abs(Math.sin(v.x * 4) * Math.sin(v.y * 4 + 1) * Math.cos(v.z * 4)), .7); if (b.shape === 'shard') { const q = Math.max(Math.abs(v.x * .8 + v.y * .6), Math.abs(v.y * .8 - v.z * .6), Math.abs(v.z * .8 + v.x * .6), Math.abs(v.x - v.z) * .75); k = Math.min(1.3, .92 / q); }
    v.multiplyScalar(k * .86); if (b.shape === 'long') { v.z *= 1.45; v.x *= .82; v.y *= .82; } if (b.shape === 'double') { const s = v.x < 0 ? -1 : 1; v.x = v.x * .72 + s * .42 * Math.min(1, Math.abs(v.x) * 3); v.y *= s < 0 ? .85 : 1; } p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const flat = b.shape === 'shard' || b.shape === 'crust';
  const mat = new THREE.MeshPhysicalMaterial({ color: b.color, roughness: b.fuzzy ? 1 : b.shape === 'crust' ? .75 : .12, metalness: b.metal ? .85 : 0, clearcoat: b.fuzzy ? 0 : 1, clearcoatRoughness: .06, emissive: b.color, emissiveIntensity: .12 + (b.glow ?? 0) * .5, flatShading: flat, transparent: !b.fuzzy && !b.metal, opacity: .94 });
  mat.onBeforeCompile = s => { s.uniforms.inC = { value: new THREE.Color(b.inner) }; s.fragmentShader = 'uniform vec3 inC;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float fr = 1.0 - saturate(dot(normalize(vViewPosition), normal)); totalEmissiveRadiance += inC * (pow(fr, 2.2) * .55 + .12 * smoothstep(.2, 0., fr));'); }; mat.customProgramCacheKey = () => 'boog';
  const shapeG = b.shape === 'ring' ? new THREE.TorusGeometry(.72, .36, 18, 40) : g; const m = new THREE.Mesh(shapeG, mat); m.castShadow = true; G.add(m);
  if (!b.fuzzy && !flat) { const bub = new THREE.MeshBasicMaterial({ color: b.inner, transparent: true, opacity: .55 }); for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(r.range(.05, .11), 8, 6), bub); s.position.set(r.range(-.5, .5), r.range(-.4, .6), r.range(-.5, .5)).setLength(r.range(.78, .9)); G.add(s); } }
  if (b.fuzzy) { const fm = new THREE.MeshStandardMaterial({ color: b.inner, roughness: 1 }); for (let i = 0; i < 40; i++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.006, .012, .4, 4), fm); const d = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).normalize(); h.position.copy(d.clone().multiplyScalar(.95)); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); G.add(h); } }
  G.scale.setScalar(R); G.userData.r = R; return G;
}
