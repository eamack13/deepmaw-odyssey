// Portraits for the dialogue box: each person who has a 3D model is photographed once, by a small renderer of their own
// that is thrown away afterwards, so the face that talks to you is the face you walked up to (in every world).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LOOKS, PersonModel, type PersonSpec } from './personModel';

const SITTERS: Record<string, { look: PersonSpec; rim: number; /** where the camera aims, and how wide it frames */ y?: number; dist?: number; x?: number }> = {
  mara: { look: LOOKS.mara, rim: 0x7fe0e8 }, aster: { look: LOOKS.aster, rim: 0xa9d6ff }, ilse: { look: LOOKS.harrow, rim: 0xb8d0e0, dist: 1.14, y: 0.03 },
  wren: { look: LOOKS.wren, rim: 0xffd48a }, cassius: { look: LOOKS.cass, rim: 0x8fb0ff }, painter: { look: LOOKS.painter, rim: 0xe89ac8, dist: 1.25, y: 0.09 }, brine: { look: LOOKS.brine, rim: 0x8fe0c0, dist: 1.22, x: 0.05 },
};
const W = 300, H = 296, shots: Record<string, HTMLCanvasElement> = {};
let started = false;

async function photograph() {
  const cv = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setSize(W, H, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const pm = new THREE.PMREMGenerator(R), env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  for (const [id, q] of Object.entries(SITTERS)) {
    const S = new THREE.Scene(); S.environment = env; S.environmentIntensity = 0.35;
    const key = new THREE.DirectionalLight(0xffe2bc, 2.6); key.position.set(-1.6, 2.6, 2.4); const rim = new THREE.DirectionalLight(q.rim, 3.2); rim.position.set(1.8, 2.2, -1.6); S.add(key, rim);
    const m = new PersonModel(q.look, id); await m.loaded; m.group.rotation.y = 0.32; S.add(m.group);
    m.update(0.4, false); m.group.updateMatrixWorld(true);
    const head = new THREE.Vector3(); (m.group.getObjectByName('Head') ?? m.group).getWorldPosition(head);
    const cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 20); cam.position.set(head.x + 0.04, head.y + 0.06, head.z + (q.dist ?? 1.08)); cam.lookAt(head.x + (q.x ?? 0), head.y - 0.01 + (q.y ?? 0), head.z);
    // the textures inside the build are still being decoded when the model is ready: take the picture once they are
    for (let k = 0; k < 60 && !texturesIn(m.group); k++) await new Promise((r) => setTimeout(r, 50));
    R.render(S, cam);
    const out = document.createElement('canvas'); out.width = W; out.height = H; out.getContext('2d')!.drawImage(cv, 0, 0); shots[id] = out;
  }
  env.dispose(); pm.dispose(); R.dispose(); R.forceContextLoss();
}
function texturesIn(o: THREE.Object3D) {
  let ok = true;
  o.traverse((c) => { for (const m of [(c as THREE.Mesh).material].flat()) { const t = (m as THREE.MeshStandardMaterial | undefined)?.map; if (t && !t.image) ok = false; } });
  return ok;
}

/** the photograph of this person, or null until it is ready (or if they have no 3D model) */
export function portraitOf(id: string): HTMLCanvasElement | null {
  if (!started && SITTERS[id]) { started = true; photograph().catch(() => { /* no second WebGL context to be had: the drawn portrait stays */ }); }
  return shots[id] ?? null;
}
