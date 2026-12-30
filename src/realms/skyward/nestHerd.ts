// Draws every tower and creature of the Nest Defense from the sculpted models (nestModels.ts): one instanced mesh per
// piece, however many copies walk the beach. Each frame: begin(), add() each copy with a pose, end().
import * as THREE from 'three';
import { HERD_MATS, hasNest, nestModel, type NestModel } from './nestModels';

/** how far one piece is moved from its resting place this frame */
export interface Pose { rx: number; ry: number; rz: number; x: number; y: number; z: number; sx: number; sy: number; sz: number }
export type Poser = (piece: string, p: Pose) => void;
interface Kind { m: NestModel; n: number; cap: number; ims: { im: THREE.InstancedMesh; piece: number }[]; world: THREE.Matrix4[] }

const WHITE = new THREE.Color(1, 1, 1), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), M = new THREE.Matrix4();
const P: Pose = { rx: 0, ry: 0, rz: 0, x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1 };

export class Herd {
  readonly group = new THREE.Group();
  private kinds = new Map<string, Kind>();
  constructor(private shadows = true) {}
  private kind(name: string): Kind {
    let k = this.kinds.get(name);
    if (!k) { const m = nestModel(name); k = { m, n: 0, cap: 0, ims: [], world: m.pieces.map(() => new THREE.Matrix4()) }; this.kinds.set(name, k); }
    return k;
  }
  private grow(k: Kind, cap: number) {
    for (const { im } of k.ims) { this.group.remove(im); }
    const old = k.ims; k.cap = cap; k.ims = [];
    k.m.pieces.forEach((pc, i) => { for (const g of pc.meshes) {
      const im = new THREE.InstancedMesh(g.geo, HERD_MATS[g.mat], cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false; im.castShadow = this.shadows && g.mat !== 'glow' && g.mat !== 'glass'; im.receiveShadow = g.mat === 'matte' || g.mat === 'gloss'; if (g.mat === 'glass') im.renderOrder = 3; im.count = 0;
      const o = old[k.ims.length]; if (o) { (im.instanceMatrix.array as Float32Array).set(o.im.instanceMatrix.array as Float32Array); (im.instanceColor.array as Float32Array).set(o.im.instanceColor!.array as Float32Array); o.im.dispose(); }
      k.ims.push({ im, piece: i }); this.group.add(im);
    } });
  }
  begin() { for (const k of this.kinds.values()) k.n = 0; }
  /** one copy, standing at `root`; `pose` moves its pieces; `tint` brightens (a hit) or darkens (asleep) all of it */
  add(name: string, root: THREE.Matrix4, pose?: Poser, tint: THREE.Color = WHITE) {
    if (!hasNest(name)) return;
    const k = this.kind(name); if (k.n >= k.cap) this.grow(k, Math.max(8, k.cap * 2));
    k.m.pieces.forEach((pc, i) => {
      P.rx = P.ry = P.rz = P.x = P.y = P.z = 0; P.sx = P.sy = P.sz = 1; pose?.(pc.name, P);
      M.compose(v.set(pc.at.x + P.x, pc.at.y + P.y, pc.at.z + P.z), q.setFromEuler(e.set(P.rx, P.ry, P.rz)), s.set(P.sx, P.sy, P.sz));
      k.world[i].multiplyMatrices(pc.parent < 0 ? root : k.world[pc.parent], M);
    });
    for (const { im, piece } of k.ims) { im.setMatrixAt(k.n, k.world[piece]); im.setColorAt(k.n, tint); }
    k.n++;
  }
  end() { for (const k of this.kinds.values()) for (const { im } of k.ims) { im.count = k.n; im.visible = k.n > 0; if (k.n) { im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; } } }
  /** where the copies of a model stand (for things added beside them) */
  where(name: string) { const k = this.kinds.get(name), out: { x: number; y: number; z: number; s: number }[] = []; if (!k || !k.ims.length) return out; const root = k.ims[0].im; for (let i = 0; i < k.n; i++) { root.getMatrixAt(i, M); v.setFromMatrixPosition(M); s.setFromMatrixScale(M); out.push({ x: v.x, y: v.y, z: v.z, s: s.x }); } return out; }
  dispose() { for (const k of this.kinds.values()) for (const { im } of k.ims) im.dispose(); this.kinds.clear(); }
}

// ---------------------------------------------------------------- how each creature moves
export interface Gait { t: number; seed: number; /** steps taken: grows with distance */ step: number; /** 0..1: something is holding it, it lashes out */ fight: number; /** 0..1 boss wind-up */ wind: number; puff: number; naked: boolean }
const blink = (t: number, seed: number) => ((t * 0.31 + seed * 0.37) % 1 < 0.035 ? 0.12 : 1);
export function creaturePose(model: string, g: Gait): Poser {
  const w = g.step, S = Math.sin(w), C = Math.cos(w), idle = Math.sin(g.t * 2.2 + g.seed), snap = g.fight * Math.sin(g.t * 13 + g.seed);
  return (n, p) => {
    if (n === 'eyes') p.sy = blink(g.t, g.seed);
    switch (model) {
      case 'crab': case 'hermit': case 'bailiff':
        if (n === 'body') { p.y = Math.abs(S) * 1.6; p.rz = S * 0.05; }
        else if (n === 'legsL') { p.ry = S * 0.24; p.y = Math.max(0, C) * 1.5; } else if (n === 'legsR') { p.ry = -S * 0.24; p.y = Math.max(0, -C) * 1.5; }
        else if (n === 'clawL') { p.rx = -0.12 - g.fight * 0.5 + snap * 0.4 - g.wind * 1.1; p.y = idle + g.wind * 6; } else if (n === 'clawR') { p.rx = -0.12 - g.fight * 0.5 - snap * 0.4 - g.wind * 1.5; p.y = -idle + g.wind * 10; }
        else if (n === 'stalk') { p.rz = idle * 0.1; p.rx = S * 0.05; } else if (n === 'hat') { p.rz = S * 0.05; p.y = Math.abs(S) * 2.4 + g.wind * 3; }
        else if (n === 'shell') { if (g.naked) p.sx = p.sy = p.sz = 0.001; else { p.rz = S * 0.06; p.y = Math.abs(C); } }
        break;
      case 'eel': if (/^s\d/.test(n)) { const i = +n[1]; p.ry = Math.sin(w * 1.6 - i * 0.95) * (i ? 0.36 : 0.22); } break;
      case 'drift': if (n === 'bell') { const k = Math.sin(g.t * 3.2 + g.seed) * 0.08; p.sx = p.sz = 1 + k; p.sy = 1 - k; } else if (n === 'arms') { p.rx = -0.25 + Math.sin(g.t * 3.2 + g.seed - 0.9) * 0.16; p.rz = idle * 0.1; } break;
      case 'urchin': if (n === 'spin') p.rx = w * 0.55; else if (n === 'body') p.rz = S * 0.08; break;
      case 'puffer': if (n === 'body') { const k = 1 + g.puff * 0.34; p.sx = p.sy = p.sz = k; p.y = Math.abs(S) * 3 + g.puff * 4; } else if (n === 'finL') p.rz = 0.3 * S; else if (n === 'finR') p.rz = -0.3 * S; break;
      case 'nipper': case 'fishling':
        if (n === 'body') { p.y = Math.abs(Math.sin(w * 0.8)) * 7; p.rx = -Math.cos(w * 1.6) * 0.22; p.ry = S * 0.12; } else if (n === 'tail') { p.ry = -S * 0.6; if (model === 'fishling') p.y = 0; } else if (n === 'finL') p.rz = S * 0.5; else if (n === 'finR') p.rz = -S * 0.5;
        break;
      case 'shieldback': if (n === 'legsL') p.rx = S * 0.28; else if (n === 'legsR') p.rx = -S * 0.28; else if (n === 'tail') p.ry = S * 0.24; else if (n === 'body') { p.rz = S * 0.05; p.y = Math.abs(C); } break;
      case 'flounder': if (n === 'body') { p.rx = S * 0.08; p.y = 1 + S; } else if (n === 'tail') { p.rx = -S * 0.4; } break;
      case 'mender': if (n === 'body') { p.y = Math.abs(S) * 2; p.rz = S * 0.07; } else if (n === 'plume') { p.rx = -0.1 + C * 0.14; p.rz = idle * 0.14; const k = 1 + Math.max(0, idle) * 0.12; p.sx = p.sy = p.sz = k; } break;
      case 'sandshark': if (n === 'tail') p.ry = S * 0.55; else if (n === 'body') p.ry = -S * 0.1; else if (n === 'finL') p.rz = 0.14 * C; else if (n === 'finR') p.rz = -0.14 * C; break;
      case 'grey': case 'hero': case 'folk': case 'folk2': case 'chick':
        if (n === 'body' || n === 'head') { p.rz = S * 0.09; p.y = Math.abs(C) * 1.4; if (n === 'head') p.ry = idle * 0.16; }
        else if (n === 'footL') { p.y = Math.max(0, S) * 3; p.rx = C * 0.4; } else if (n === 'footR') { p.y = Math.max(0, -S) * 3; p.rx = -C * 0.4; }
        else if (n === 'flipL') { p.rz = -0.2 - Math.abs(C) * 0.2 - g.fight * (0.7 + snap * 0.7) - g.wind * 1.9; p.y = Math.abs(C) * 1.4; } else if (n === 'flipR') { p.rz = 0.2 + Math.abs(C) * 0.2 + g.fight * (0.7 - snap * 0.7) + g.wind * 1.9; p.y = Math.abs(C) * 1.4; }
        else if (n === 'scarf') { p.ry = Math.sin(g.t * 4 + g.seed) * 0.22; p.y = Math.abs(C) * 1.4; }
        break;
      case 'bellows': if (n === 'body') { const k = Math.sin(g.t * 2 + g.seed) * 0.03 + g.wind * 0.22; p.sx = 1 + k; p.sz = 1 + k; p.sy = 1 - k * 0.3; } else if (n === 'pipes') { p.y = g.wind * 8; p.rz = S * 0.04; } else if (n === 'finL') p.rz = 0.3 * S; else if (n === 'finR') p.rz = -0.3 * S; break;
      case 'gulper': if (n === 'jaw') p.rx = 0.05 + Math.max(0, idle) * 0.08 + g.wind * 0.55 + g.fight * 0.2 * (1 + snap); else if (n === 'body') p.rx = -g.wind * 0.16; else if (n === 'lure') { p.rx = Math.sin(g.t * 2 + g.seed) * 0.18; p.rz = idle * 0.12; } else if (n === 'tail') p.ry = S * 0.34; else if (n === 'finL') p.rz = 0.24 * S; else if (n === 'finR') p.rz = -0.24 * S; break;
      case 'tallone': if (n === 'body') { p.rz = S * 0.025; } else if (n === 'head') { p.rz = S * 0.05 + idle * 0.03; p.ry = idle * 0.2; p.rx = g.wind * 0.35; } else if (n === 'flipL') { p.rx = S * 0.2; p.rz = -g.wind * 1.5; } else if (n === 'flipR') { p.rx = -S * 0.2; p.rz = g.wind * 1.5; } break;
    }
  };
}

/** the towers: they breathe, look where they shoot, kick when they fire, and shut their eyes when put to sleep */
export interface TowerPose { t: number; seed: number; aim: number; kick: number; beam: number; asleep: boolean; shots: number }
export function towerPose(model: string, g: TowerPose): Poser {
  const id = model.slice(0, -1), breathe = Math.sin(g.t * 1.9 + g.seed), k = Math.sin(g.kick * Math.PI);
  return (n, p) => {
    if (n === 'eyes') { p.sy = g.asleep ? 0.12 : blink(g.t, g.seed) * (1 - k * 0.35); return; }
    switch (id) {
      case 'coral': if (n === 'top') { p.sy = 1 + breathe * 0.02 - k * 0.18; p.sx = p.sz = 1 - breathe * 0.01 + k * 0.12; p.rz = breathe * 0.025; } break;
      case 'cannon': if (n === 'aim') p.ry = g.aim; else if (n === 'barrel') { p.z = -k * 6; p.rx = -k * 0.12; } else if (n === 'lid') p.rx = -k * 0.5 + breathe * 0.03; else if (n === 'pearl') p.y = breathe * 0.6; else if (n === 'spin') p.rz = g.shots * 1.2566 + (1 - g.kick) * 0.5; break;
      case 'jelly': if (n === 'bell') { p.y = Math.sin(g.t * 2.4 + g.seed) * 2.4 + k * 3; const q2 = Math.sin(g.t * 2.4 + g.seed + 0.8) * 0.05 + k * 0.16; p.sx = p.sz = 1 + q2; p.sy = 1 - q2; } break;
      case 'kelp': if (n === 'sway' || n === 'top') { p.rz = Math.sin(g.t * 1.5 + g.seed) * 0.05 + k * 0.1; p.rx = Math.cos(g.t * 1.2 + g.seed) * 0.05; } break;
      case 'beam': if (n === 'lamp') p.ry = g.beam; else if (n === 'aim') p.ry = g.beam; break;
    }
  };
}
