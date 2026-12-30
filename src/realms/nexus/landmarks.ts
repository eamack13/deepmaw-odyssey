// Signature landmarks: hand-designed showpieces, one or more per world (docs/design.md, "Landmarks").
// Everything here is bespoke procedural geometry; no third-party assets.
import * as THREE from 'three';
import * as K from './kit3d';

/** A tube along a curve whose radius changes from r0 to r1 (with an optional bulge in the middle). */
function taperTube(curve: THREE.Curve<THREE.Vector3>, r0: number, r1: number, seg = 24, rad = 10, bulge = 0) {
  const g = new THREE.TubeGeometry(curve, seg, 1, rad, false), pos = g.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const k = i / seg, c = curve.getPointAt(k), r = r0 + (r1 - r0) * k + Math.sin(k * Math.PI) * bulge;
    for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; v.fromBufferAttribute(pos, n).sub(c).multiplyScalar(r).add(c); pos.setXYZ(n, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); return g;
}
const curve = (pts: [number, number, number][]) => new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));

export interface Fountain { group: THREE.Group; jets: { from: THREE.Vector3; to: THREE.Vector3; drops: THREE.Vector3[]; h: number }[]; streams: THREE.Texture[]; splashes: THREE.Mesh[]; spray: THREE.Points; water: THREE.Mesh; light: THREE.PointLight; gold: THREE.MeshStandardMaterial }

/**
 * The Golden Fountain of Vey: a gilded sauropod rearing out of an octagonal basin, water arcing from its mouth and
 * and four gilded fish spouting from the rim. The plaque says it honours the city's first mayor, "a large and gentle animal".
 */
export function goldenDinoFountain(): Fountain {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a848, metalness: 1, roughness: 0.26, envMapIntensity: 1.4 });
  const goldDark = new THREE.MeshStandardMaterial({ color: 0x8a6420, metalness: 1, roughness: 0.42 });
  const stone = K.M.darkStone(), pale = K.M.stone();
  // basin: an octagon of dark stone with a pale rim, and a second, raised inner bowl
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.9, 0.7, 8, 1, true), stone); outer.position.y = 0.35; outer.rotation.y = Math.PI / 8; outer.material.side = THREE.DoubleSide; g.add(outer);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.16, 4, 8), pale); rim.rotation.x = Math.PI / 2; rim.rotation.z = Math.PI / 8; rim.position.y = 0.72; g.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.7, 8), stone); floor.rotation.x = -Math.PI / 2; floor.rotation.z = Math.PI / 8; floor.position.y = 0.05; g.add(floor);
  const water = new THREE.Mesh(new THREE.CircleGeometry(2.62, 32), new THREE.MeshStandardMaterial({ color: 0x0c1a22, roughness: 0.04, metalness: 0.9, transparent: true, opacity: 0.88 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.5; g.add(water);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.1, 1.0, 8), pale); plinth.position.y = 0.5; g.add(plinth);
  const plinthCap = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.9, 0.16, 8), goldDark); plinthCap.position.y = 1.06; g.add(plinthCap);
  // four small gilded fish spouting inward from the rim (the city's other mayors, presumably)
  const fishSpouts: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, f = new THREE.Group();
    const bod = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), gold); bod.scale.set(1.5, 0.8, 0.7); f.add(bod);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 4), gold); tail.rotation.z = -Math.PI / 2; tail.position.x = 0.38; f.add(tail);
    f.position.set(Math.cos(a) * 2.72, 0.95, Math.sin(a) * 2.72); f.rotation.y = -a + Math.PI; f.rotation.z = -0.5; g.add(f);
    fishSpouts.push(new THREE.Vector3(Math.cos(a) * 2.45, 0.92, Math.sin(a) * 2.45));
  }
  // the dinosaur: a long-necked sauropod standing on the plinth, front higher than back, neck raised toward the
  // Lighthouse, tail draped over the rim toward whoever walks up from the Salt Steps. Front is -z.
  const dino = new THREE.Group(); dino.position.y = 1.14; g.add(dino);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), gold); body.scale.set(0.78, 0.82, 1.55); body.rotation.x = 0.14; body.position.set(0, 1.85, 0.1); dino.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), goldDark); belly.scale.set(0.6, 0.45, 1.2); belly.position.set(0, 1.42, 0.15); dino.add(belly);
  // columnar legs: front legs longer (a sloping back), slight taper, flat round feet
  const col = (x: number, z: number, top: number, r: number) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.18, top, 10), gold); l.position.set(x, top / 2, z); dino.add(l);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(r * 1.08, 10, 8), gold); knee.position.set(x, top * 0.48, z); knee.scale.y = 0.8; dino.add(knee);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.3, r * 1.45, 0.14, 12), goldDark); foot.position.set(x, 0.07, z); dino.add(foot);
  };
  col(-0.48, -0.9, 2.25, 0.21); col(0.48, -0.9, 2.25, 0.21); col(-0.5, 1.0, 1.85, 0.24); col(0.5, 1.0, 1.85, 0.24);
  const neckC = curve([[0, 2.35, -1.05], [0, 3.35, -1.55], [0.08, 4.35, -1.75], [0.2, 5.0, -1.7], [0.3, 5.3, -1.85]]);
  dino.add(new THREE.Mesh(taperTube(neckC, 0.44, 0.15, 30, 12), gold));
  const head = new THREE.Group(); head.position.copy(neckC.getPointAt(1)); head.rotation.set(0.35, 0.25, 0); dino.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), gold); skull.scale.set(0.8, 0.8, 1.1); head.add(skull);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), gold); snout.scale.set(0.85, 0.7, 1.4); snout.position.set(0, -0.06, -0.26); head.add(snout);
  const brow = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), gold); brow.position.set(0, 0.16, -0.04); head.add(brow);
  for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshStandardMaterial({ color: 0x1a0d04, roughness: 0.2, metalness: 0.4 })); eye.position.set(sx * 0.15, 0.07, -0.1); head.add(eye); }
  const tailC = curve([[0, 1.85, 1.45], [0.05, 1.55, 2.25], [0.3, 1.0, 2.85], [0.9, 0.25, 3.15], [1.6, -0.25, 3.0], [2.1, -0.4, 2.55]]);
  dino.add(new THREE.Mesh(taperTube(tailC, 0.4, 0.04, 36, 10), gold));
  // a crest of small plates down the neck, back and tail
  const crest = (c: THREE.Curve<THREE.Vector3>, n: number, r: (k: number) => number, a: number, b: number) => { for (let i = 0; i < n; i++) { const k = a + (b - a) * (i / (n - 1)), p = c.getPointAt(k), tg = c.getTangentAt(k), pl = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 4), goldDark); const up = new THREE.Vector3(0, 1, 0).addScaledVector(tg, -tg.y).normalize(); pl.position.copy(p).addScaledVector(up, r(k)); pl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); dino.add(pl); } };
  crest(neckC, 10, (k) => 0.44 + (0.15 - 0.44) * k, 0.05, 0.85); crest(tailC, 9, (k) => 0.4 + (0.04 - 0.4) * k, 0.05, 0.7);
  for (let i = 0; i < 5; i++) { const pl = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 4), goldDark); const z = -0.9 + i * 0.55; pl.position.set(0, 1.85 + 0.82 * Math.sqrt(Math.max(0, 1 - (z - 0.1) ** 2 / 2.4)) + 0.02, z); dino.add(pl); }
  g.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // water: an arc from the mouth, and the four fish
  const dropMat = new THREE.PointsMaterial({ map: K.softTex('glow'), size: 0.1, color: 0xbfe6ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  // each jet is a continuous stream (a thin tube with a scrolling streaky texture), a few bright drops for sparkle,
  // and a ring of ripples where it lands
  const streams: THREE.Texture[] = [], splashes: THREE.Mesh[] = [];
  const mk = (from: THREE.Vector3, to: THREE.Vector3, h: number, n: number, r = 0.035) => {
    const mid = from.clone().lerp(to, 0.5);
    const arc = new THREE.QuadraticBezierCurve3(from.clone(), new THREE.Vector3(mid.x, (from.y + to.y) / 2 + h * 2, mid.z), to.clone());
    const tex = streakTex(); streams.push(tex);
    const tube = new THREE.Mesh(taperTube(arc, r, r * 1.6, 24, 6), new THREE.MeshBasicMaterial({ map: tex, color: 0xcfeeff, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(tube);
    const sp = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.12, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.copy(to).setY(0.52); g.add(sp); splashes.push(sp);
    const drops = Array.from({ length: n }, () => new THREE.Vector3());
    return { from, to, drops, h };
  };
  g.updateMatrixWorld(true);
  const mouth = snout.localToWorld(new THREE.Vector3(0, -0.02, -0.2));
  const jets = [mk(mouth, new THREE.Vector3(0.9, 0.5, -2.35), 0.55, 14, 0.05), ...fishSpouts.map((p) => mk(p, p.clone().multiplyScalar(0.62).setY(0.5), 0.35, 4))];
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(jets.reduce((a, j) => a + j.drops.length, 0) * 3), 3)); const spray = new THREE.Points(sg, dropMat); spray.frustumCulled = false; g.add(spray);
  // the fountain glows from inside the basin: candle-amber on gold
  const light = new THREE.PointLight(0xffc070, 14, 9, 1.6); light.position.set(0, 0.9, -1.8); g.add(light);
  return { group: g, jets, streams, splashes, spray, water, light, gold };
}

/** animate a fountain's jets (drops travel along parabolas) */
export function animateFountain(f: Fountain, t: number) {
  const P = f.spray.geometry.getAttribute('position') as THREE.BufferAttribute; let q = 0;
  for (const j of f.jets) j.drops.forEach((d, i) => {
    const k = (t * 0.9 + i / j.drops.length) % 1;
    d.lerpVectors(j.from, j.to, k); d.y += Math.sin(k * Math.PI) * j.h; P.setXYZ(q++, d.x, d.y, d.z);
  }); P.needsUpdate = true;
  for (const tx of f.streams) tx.offset.x = -t * 1.6;
  f.splashes.forEach((sp, i) => { const k = (t * 1.3 + i * 0.37) % 1; sp.scale.setScalar(1 + k * 3); (sp.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - k); });
}

/** streaks along a water stream (u runs along the jet) */
function streakTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 16; const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 128, 16);
  for (let i = 0; i < 40; i++) { const y = Math.random() * 16, l = 10 + Math.random() * 40, px = Math.random() * 128, a = 0.25 + Math.random() * 0.6; x.fillStyle = `rgba(255,255,255,${a})`; x.fillRect(px, y, l, 1 + Math.random() * 2); x.fillRect(px - 128, y, l, 1.5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
}
