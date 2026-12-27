// The old guardians, from above: a silhouette for each, drawn once and laid under the water by the sea shader.
// Colour in the texture is light (an eye, a lure, a row of lamps); the alpha is the body.
import * as THREE from 'three';
type G = CanvasRenderingContext2D;
const N = 512, TAU = Math.PI * 2;
/** a body along a spine: x 0..1 nose to tail (nose on the right), half-width by `w` */
function body(g: G, spine: (u: number) => number, w: (u: number) => number, x0 = 0.96, x1 = 0.04) {
  g.beginPath(); for (const s of [1, -1]) for (let i = 0; i <= 60; i++) { const u = s > 0 ? i / 60 : 1 - i / 60; g.lineTo((x0 + (x1 - x0) * u) * N, (0.5 + spine(u) + s * w(u)) * N); } g.closePath(); g.fill();
}
const fin = (g: G, x: number, y: number, dx: number, dy: number, w: number) => { g.beginPath(); g.moveTo((x + w) * N, y * N); g.quadraticCurveTo((x + dx * 0.4 + w) * N, (y + dy * 0.8) * N, (x + dx) * N, (y + dy) * N); g.quadraticCurveTo((x + dx * 0.4) * N, (y + dy * 0.4) * N, (x - w) * N, y * N); g.fill(); };
const lamp = (g: G, x: number, y: number, r: number, c: string) => { const q = g.createRadialGradient(x * N, y * N, 0, x * N, y * N, r * N); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect((x - r) * N, (y - r) * N, r * 2 * N, r * 2 * N); };
const DRAW: Record<string, (g: G) => void> = {
  snapjaw: (g) => { body(g, () => 0, (u) => (u < 0.24 ? 0.028 + u * 0.2 + Math.abs(Math.sin(u * 70)) * 0.007 : u < 0.66 ? 0.075 + 0.075 * Math.sin(((u - 0.24) / 0.42) * Math.PI) : 0.075 * Math.pow(1 - (u - 0.66) / 0.34, 1.2))); for (const s of [1, -1]) { fin(g, 0.6, 0.5 + s * 0.1, -0.1, s * 0.2, 0.05); fin(g, 0.36, 0.5 + s * 0.08, -0.1, s * 0.14, 0.035); lamp(g, 0.74, 0.5 + s * 0.045, 0.02, '#ffd24a'); } },
  moray: (g) => { body(g, (u) => Math.sin(u * 8 + 0.4) * 0.1 * (0.25 + u), (u) => 0.055 * Math.pow(Math.sin(Math.min(1, u * 1.02 + 0.12) * Math.PI), 0.5) + (u > 0.12 ? 0.012 : 0)); lamp(g, 0.9, 0.52, 0.02, '#ffb0c8'); },
  wyrm: (g) => { const sp = (u: number) => Math.sin(u * 11) * 0.09 * (0.2 + u * 0.8); body(g, sp, (u) => 0.05 * (1 - u * 0.75) + (u < 0.1 ? 0.02 : 0)); for (let i = 1; i < 12; i++) { const u = i / 12.5, x = 0.96 - 0.92 * u; for (const s of [1, -1]) fin(g, x, 0.5 + sp(u) + s * 0.03, -0.06, s * (0.1 - u * 0.04), 0.012); } lamp(g, 0.92, 0.52, 0.022, '#c8ff6a'); },
  squid: (g) => { body(g, () => 0, (u) => (u < 0.42 ? 0.1 * Math.sin(Math.min(1, u * 2.2 + 0.05) * Math.PI * 0.62) : 0.03), 0.97, 0.3); for (const s of [1, -1]) fin(g, 0.84, 0.5, -0.1, s * 0.2, 0.09); g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = (i - 3.5) / 3.5; for (let k = 0; k < 24; k++) { const u = k / 23, x = 0.62 - u * 0.56, y = 0.5 + a * (0.06 + u * 0.17) + Math.sin(u * 7 + i) * 0.025 * u; g.beginPath(); g.arc(x * N, y * N, (1 - u * 0.8) * 9, 0, TAU); g.fill(); } } for (const s of [1, -1]) lamp(g, 0.62, 0.5 + s * 0.055, 0.028, '#ffe8b0'); },
  lurker: (g) => { body(g, () => 0, (u) => (u < 0.6 ? 0.19 * Math.pow(Math.sin(Math.min(1, u * 1.35 + 0.14) * Math.PI), 0.7) + 0.02 : 0.03 + 0.05 * Math.max(0, (u - 0.8) * 5)), 0.84, 0.16); for (const s of [1, -1]) fin(g, 0.48, 0.5 + s * 0.15, -0.12, s * 0.12, 0.04); g.strokeStyle = '#000'; g.lineWidth = 5; g.beginPath(); g.moveTo(0.72 * N, 0.5 * N); g.quadraticCurveTo(0.88 * N, 0.34 * N, 0.95 * N, 0.47 * N); g.stroke(); lamp(g, 0.95, 0.47, 0.05, '#b8f4ff'); },
  leviathan: (g) => { const sp = (u: number) => Math.sin(u * 5.2 + 0.6) * 0.06 * (0.1 + u); body(g, sp, (u) => 0.105 * Math.pow(Math.sin(Math.min(1, u * 0.93 + 0.09) * Math.PI), 0.62)); for (const s of [1, -1]) { fin(g, 0.72, 0.5 + s * 0.08, -0.2, s * 0.28, 0.05); fin(g, 0.42, 0.5 + s * 0.06, -0.1, s * 0.14, 0.03); fin(g, 0.09, 0.5 + sp(0.95), -0.07, s * 0.16, 0.03); } for (let i = 0; i < 15; i++) { const u = 0.1 + i * 0.053; lamp(g, 0.96 - 0.92 * u, 0.5 + sp(u), 0.012 + 0.004 * (i % 3), '#ff9a4a'); } for (const s of [1, -1]) lamp(g, 0.89, 0.5 + s * 0.05, 0.02, '#ffdc8a'); },
};
/** length in metres, as drawn; how sinuously it swims */
export const BOSS_SIZE: Record<string, [len: number, wiggle: number]> = { snapjaw: [80, 0.35], moray: [110, 1.2], wyrm: [140, 1.3], squid: [130, 0.4], lurker: [90, 0.2], leviathan: [300, 0.7] };
export function bossTexture(kind: string) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d')!; g.filter = 'blur(3px)'; g.fillStyle = '#000'; (DRAW[kind] ?? DRAW.leviathan)(g);
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
