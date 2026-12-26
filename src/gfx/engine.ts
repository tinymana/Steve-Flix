import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export type Quality = 'low' | 'medium' | 'high';
/** Owns the renderer, the frame loop, quality settings and slow motion. */
export class Engine {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(42, 1, .1, 900); canvas: HTMLCanvasElement;
  quality: Quality = 'medium'; timeScale = 1; private composer: EffectComposer | null = null; private bokeh: BokehPass | null = null; private last = 0; private raf = 0; dofFocus: number | null = null;
  onFrame: (dt: number, raw: number) => void = () => {}; paused = false; fps = 60; private slow = 0; private drop = 0; auto = true; manual = false;
  constructor(host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); this.canvas = this.renderer.domElement; this.canvas.id = 'gl'; host.prepend(this.canvas);
    const r = this.renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.06;
    addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250)); this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.paused = true; }); this.canvas.addEventListener('webglcontextrestored', () => { this.paused = false; }); this.resize();
  }
  setQuality(q: Quality) { this.quality = q; this.drop = 0; this.resize(); }
  resize() {
    const w = innerWidth, h = innerHeight; const cap = { low: 1, medium: 1.75, high: 2 }[this.quality]; const pr = Math.max(.7, Math.min(devicePixelRatio || 1, cap) - this.drop); this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.composer?.dispose(); this.composer = null; this.bokeh = null;
    if (this.quality === 'high') { const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 }); const c = new EffectComposer(this.renderer, rt); c.addPass(new RenderPass(this.scene, this.camera)); this.bokeh = new BokehPass(this.scene, this.camera, { focus: 6, aperture: .0006, maxblur: .006 }); this.bokeh.enabled = false; c.addPass(this.bokeh); c.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .2, .45, .95)); c.addPass(new OutputPass()); this.composer = c; }
  }
  get portrait() { return innerHeight > innerWidth; }
  start() { this.last = performance.now(); const loop = (t: number) => { this.raf = requestAnimationFrame(loop); if (this.manual) return; const raw = Math.max(0, Math.min(.1, (t - this.last) / 1000)); this.last = t; if (document.hidden || this.paused) return; this.step(raw); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); }
  /** One frame. Tests call this directly with a fixed step. */
  step(raw: number, draw = true) {
    this.fps += ((1 / Math.max(raw, .001)) - this.fps) * .04; this.onFrame(raw * this.timeScale, raw); if (draw) this.render();
    if (this.auto && !this.manual) { this.slow = this.fps < 33 ? this.slow + raw : Math.max(0, this.slow - raw * .5); if (this.slow > 3 && this.drop < .9) { this.drop += .3; this.slow = 0; this.resize(); } }
  }
  render() { if (this.composer) { if (this.bokeh) { this.bokeh.enabled = this.dofFocus !== null; if (this.dofFocus !== null) (this.bokeh.uniforms as Record<string, { value: number }>).focus!.value = this.dofFocus; } this.composer.render(); } else this.renderer.render(this.scene, this.camera); }
}
export function disposeTree(o: THREE.Object3D) { o.traverse(c => { const m = c as THREE.Mesh; m.geometry?.dispose(); const mm = m.material as THREE.Material | THREE.Material[] | undefined; if (mm) for (const x of Array.isArray(mm) ? mm : [mm]) { for (const v of Object.values(x)) if (v instanceof THREE.Texture && !v.userData.keep) v.dispose(); x.dispose(); } }); o.removeFromParent(); }
