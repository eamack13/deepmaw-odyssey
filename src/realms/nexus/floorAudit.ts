// A check on the city's floors (used by the tests): everywhere the Diver can walk, is the floor you see the floor you
// stand on? The city is drawn straight down in slices, the height of what is drawn is read back, and compared.
import * as THREE from 'three';
import { Body, STEP_UP, type World } from '../../engine/thirdPerson';

export interface Mismatch { x: number; z: number; stand: number; seen: number | null }
/** every place reachable on foot (and by jumping down) from the start, on a grid */
export function walkable(world: World, sx: number, sz: number, step = 0.5): [number, number, number][] {
  const b = new Body(world), out: [number, number, number][] = [], seen = new Set<string>(); b.place(sx, sz);
  const key = (x: number, z: number, y: number) => `${Math.round(x / step)},${Math.round(z / step)},${Math.round(y * 4)}`, q: [number, number, number][] = [[b.x, b.y, b.z]]; seen.add(key(b.x, b.z, b.y));
  while (q.length) {
    const [x, y, z] = q.pop()!; out.push([x, y, z]); b.x = x; b.y = y; b.z = z; b.grounded = true;
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      b.y = y; if (!b.canStand(x + dx, z + dz)) continue; const g = b.footGround(x + dx, z + dz, y + STEP_UP); if (g === null) continue;
      const k = key(x + dx, z + dz, g); if (seen.has(k)) continue; seen.add(k); q.push([x + dx, g, z + dz]);
    }
  }
  return out;
}
export function auditFloors(R: THREE.WebGLRenderer, scene: THREE.Scene, world: World, spots: [number, number, number][], skip: THREE.Object3D[]) {
  const hidden: THREE.Object3D[] = [], hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; hidden.push(o); } };
  skip.forEach(hide); const sea = scene.getObjectByName('water'); if (sea) hide(sea); // the lowest Salt Steps lie under the tide, on purpose
  scene.traverse((o) => { const m = o as THREE.Mesh; if ((o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Light).isLight) hide(o); else if (m.isMesh) { const mt = [m.material].flat()[0] as THREE.MeshStandardMaterial; if ((mt.transparent && !mt.alphaTest) || !mt.visible || ((mt as unknown as THREE.ShaderMaterial).isShaderMaterial && mt.name !== 'painted')) hide(o); } });
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), N = 1024, SPAN = 64, rt = new THREE.WebGLRenderTarget(N, N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), px = new Uint8Array(N * N * 4);
  const cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, 4), bg = scene.background, fog = scene.fog, cc = R.getClearColor(new THREE.Color()).clone(), ca = R.getClearAlpha(), sh = R.shadowMap.enabled;
  const whole = scene.getObjectByName('whole') as unknown as { isBatchedMesh: boolean } | undefined; if (whole) whole.isBatchedMesh = false; // all of it, plainly: the depth paint can't read a list of pieces
  scene.background = null; scene.fog = null; scene.overrideMaterial = mat; R.shadowMap.enabled = false; R.setClearColor(0xffffff, 1); cam.rotation.set(-Math.PI / 2, 0, 0);
  const tiles = new Map<string, [number, number, number][]>(), bad: Mismatch[] = [], DOWN = 0.4;
  for (const s of spots) { const k = `${Math.floor(s[0] / 60)},${Math.floor(s[2] / 60)},${Math.round(s[1] / 0.2)}`; (tiles.get(k) ?? tiles.set(k, []).get(k)!).push(s); }
  for (const [k, list] of tiles) {
    const [tx, tz, ty] = k.split(',').map(Number), cx = tx * 60 + 30, cz = tz * 60 + 30, top = ty * 0.2 + DOWN; cam.position.set(cx, top, cz); cam.updateMatrixWorld(true);
    R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, px);
    for (const [x, y, z] of list) {
      const at = (ox: number, oz: number) => { const u = Math.floor(((x + ox - cx) / SPAN + 0.5) * N), v = Math.floor((0.5 - (z + oz - cz) / SPAN) * N), i = (v * N + u) * 4, d = px[i] / 255 + px[i + 1] / 255 / 256 + px[i + 2] / 255 / 65536; return d >= 0.999 ? null : top - d * 4; };
      // you stand on the highest thing under your footprint: something there must really be at that height
      const near: number[] = [], under: number[] = []; for (const r of [0, 0.12, 0.26, 0.4, 0.44]) for (let a = 0; a < (r ? 16 : 1); a++) { const h = at(Math.cos(a * 0.3927) * r, Math.sin(a * 0.3927) * r); if (h === null) continue; under.push(h); if (r < 0.2) near.push(h); }
      const best = under.length ? under.reduce((p, q) => (Math.abs(q - y) < Math.abs(p - y) ? q : p)) : null, sunk = near.length ? Math.min(...near) : -9; // sunk: everything right under you is above your soles
      if (best === null || Math.abs(best - y) > 0.07 || sunk > y + 0.07) bad.push({ x: +x.toFixed(2), z: +z.toFixed(2), stand: +y.toFixed(2), seen: best === null ? null : +(sunk > y + 0.07 ? sunk : best).toFixed(2) });
    }
  }
  if (whole) whole.isBatchedMesh = true; R.setRenderTarget(null); scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; R.setClearColor(cc, ca); R.shadowMap.enabled = sh; hidden.forEach((o) => { o.visible = true; }); rt.dispose(); mat.dispose();
  return { spots: spots.length, tiles: tiles.size, bad };
}
