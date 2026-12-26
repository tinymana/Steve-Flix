import * as THREE from 'three';
import { Rng } from '../sim/rng.ts';
export function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h); return c;
}
export function tex(c: HTMLCanvasElement, rx = 1, ry = rx, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); if (k < 0) c.multiplyScalar(1 + k); else c.lerp(new THREE.Color('#fff'), k); return `#${c.getHexString()}`; };
function speckle(g: CanvasRenderingContext2D, w: number, h: number, n: number, cols: string[], r0: number, r1: number, seed = 3) {
  const r = new Rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = r.pick(cols); g.globalAlpha = r.range(.15, .7); g.beginPath(); g.arc(r.range(0, w), r.range(0, h), r.range(r0, r1), 0, 7); g.fill(); } g.globalAlpha = 1;
}
export type Ground = 'tile' | 'grass' | 'track' | 'sand' | 'snow' | 'wood' | 'concrete';
export function groundTexture(kind: Ground): { map: THREE.Texture; bump: THREE.Texture; rough: number } {
  const S = 512; let rough = .95;
  const c = canvas(S, S, (g) => {
    if (kind === 'track') { g.fillStyle = '#b1352c'; g.fillRect(0, 0, S, S); speckle(g, S, S, 9000, ['#7d1f1a', '#d4564a', '#94271f', '#e47a66'], .6, 1.9); }
    if (kind === 'grass') { g.fillStyle = '#4d9a35'; g.fillRect(0, 0, S, S); const r = new Rng(5); for (let i = 0; i < 9000; i++) { g.strokeStyle = r.pick(['#3a7d28', '#64b845', '#79c955', '#2f6b22', '#8ad264']); g.globalAlpha = .55; g.lineWidth = r.range(.8, 2); const x = r.range(0, S), y = r.range(0, S); g.beginPath(); g.moveTo(x, y); g.lineTo(x + r.range(-3, 3), y - r.range(4, 12)); g.stroke(); } g.globalAlpha = 1; }
    if (kind === 'sand') { g.fillStyle = '#ecd19a'; g.fillRect(0, 0, S, S); speckle(g, S, S, 7000, ['#d6b577', '#f8e6bd', '#c9a566'], .5, 1.6); g.globalAlpha = .12; for (let y = 0; y < S; y += 32) { g.strokeStyle = '#a98545'; g.lineWidth = 8; g.beginPath(); for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin(x / S * Math.PI * 4 + y) * 6); g.stroke(); } g.globalAlpha = 1; }
    if (kind === 'snow') { g.fillStyle = '#eaf4fc'; g.fillRect(0, 0, S, S); speckle(g, S, S, 2500, ['#cfe3f3', '#ffffff', '#dcebf7'], 1, 6); }
    if (kind === 'concrete') { g.fillStyle = '#8d929b'; g.fillRect(0, 0, S, S); speckle(g, S, S, 6000, ['#797e88', '#a5aab3', '#6d727b'], .6, 2.2); g.strokeStyle = '#5f646d'; g.lineWidth = 3; g.strokeRect(0, 0, S, S); }
    if (kind === 'wood') { rough = .38; const r = new Rng(9); for (let i = 0; i < 8; i++) { const x = i * 64; for (let k = 0; k < 2; k++) { g.fillStyle = r.pick(['#d9a056', '#cf954b', '#e0aa62', '#c98d45']); g.fillRect(x, k * 256 + (i % 2) * 128 - 128, 64, 256); g.fillRect(x, 512 + (i % 2) * 128 - 128, 64, 256); } g.strokeStyle = 'rgba(90,50,15,.55)'; g.lineWidth = 2; g.strokeRect(x, -10, 64, 600); g.globalAlpha = .2; for (let k = 0; k < 9; k++) { g.strokeStyle = '#8a5520'; g.lineWidth = 1; g.beginPath(); const gx = x + r.range(6, 58); g.moveTo(gx, 0); g.bezierCurveTo(gx + r.range(-6, 6), 170, gx + r.range(-6, 6), 340, gx, 512); g.stroke(); } g.globalAlpha = 1; } }
    if (kind === 'tile') { rough = .22; g.fillStyle = '#b9b0a0'; g.fillRect(0, 0, S, S); const r = new Rng(4); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const v = r.range(-6, 6); g.fillStyle = `rgb(${232 + v},${222 + v},${203 + v})`; g.beginPath(); g.roundRect(i * 128 + 4, k * 128 + 4, 120, 120, 7); g.fill(); } speckle(g, S, S, 900, ['#cfc4ae', '#f5eedf'], .6, 2); }
  });
  const b = canvas(256, 256, (g) => { g.filter = 'grayscale(1) contrast(1.4)'; g.drawImage(c, 0, 0, 256, 256); });
  return { map: tex(c), bump: tex(b, 1, 1, false), rough };
}
export const wallTiles = (color: string) => tex(canvas(512, 512, (g, S) => {
  g.fillStyle = shade(color, .28); g.fillRect(0, 0, S, S); const r = new Rng(8);
  for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const ox = (y % 2) * 128; const gr = g.createLinearGradient(0, y * 128, 0, y * 128 + 128); const c = shade(color, r.range(-.12, .06)); gr.addColorStop(0, shade(c, .18)); gr.addColorStop(.25, c); gr.addColorStop(1, shade(c, -.16)); g.fillStyle = gr; g.beginPath(); g.roundRect(x * 256 + ox + 5, y * 128 + 5, 246, 118, 8); g.fill(); }
}));
export const terry = () => tex(canvas(128, 128, (g, S) => { g.fillStyle = '#888'; g.fillRect(0, 0, S, S); const r = new Rng(2); for (let i = 0; i < 1500; i++) { const v = r.int(40, 255); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2; g.beginPath(); g.arc(r.range(0, S), r.range(0, S), r.range(2, 4), 0, 4); g.stroke(); } }), 8, 2, false);
export const mesh = () => tex(canvas(64, 64, (g) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#222'; for (const [x, y] of [[16, 16], [48, 48]]) { g.beginPath(); g.arc(x!, y!, 6, 0, 7); g.fill(); } }), 16, 7, false);
export const skinBump = () => tex(canvas(512, 1024, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); const r = new Rng(12);
  for (let i = 0; i < 1500; i++) { const v = r.int(96, 160); g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = r.range(1, 2.5); const x = r.range(0, w), y = r.range(0, h); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y + r.range(-5, 5), x + r.range(16, 46), y + r.range(-4, 4)); g.stroke(); }
  // joint creases, v measured from the base of the finger upward
  for (const [v, n, d] of [[.30, 4, .75], [.37, 2, .5], [.67, 2, .35]] as const) for (let i = 0; i < n; i++) { const y = h * (1 - v) + (i - n / 2) * 21 + r.range(-4, 4); for (const [o, col] of [[0, `rgba(20,20,20,${d})`], [6, `rgba(235,235,235,${d * .6})`]] as const) { g.strokeStyle = col; g.lineWidth = r.range(4, 7); g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + o + Math.sin(x / w * Math.PI * 4 + i) * 7 + Math.sin(x * .05 + i * 2.1) * 4); g.stroke(); } }
}), 1, 1, false);
export function label(text: string, o: { w?: number; h?: number; bg?: string; fg?: string; font?: string; border?: string; size?: number } = {}): THREE.CanvasTexture {
  const w = o.w ?? 512, h = o.h ?? 128; const t = tex(canvas(w, h, (g) => {
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); } if (o.border) { g.strokeStyle = o.border; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); }
    let s = o.size ?? h * .66; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.fg ?? '#fff'; const f = () => { g.font = `italic 800 ${s}px "Barlow Condensed", Impact, sans-serif`; }; f(); while (g.measureText(text).width > w * .92 && s > 10) { s -= 3; f(); } g.fillText(text, w / 2, h / 2 + s * .04);
  })); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
