// People and thin things melt into dots when they're between you and the Diver, or right up against the lens. One set of
// numbers, shared by every material that has been taught to do it.
import * as THREE from 'three';
/** the Diver's middle, as the camera sees it (w: how strongly to fade, 0 while a scene has the camera) */
export const WHO = { value: new THREE.Vector4(0, 0, -5, 0) };
const TAUGHT = new WeakSet<THREE.Material>();
export function melts<T extends THREE.Material>(m: T): T {
  if (TAUGHT.has(m) || !(m as unknown as THREE.MeshStandardMaterial).isMeshStandardMaterial) return m; TAUGHT.add(m);
  const was = m.onBeforeCompile.bind(m), key = m.onBeforeCompile.toString();
  m.onBeforeCompile = (sh, r) => { was(sh, r); sh.uniforms.uWho = WHO;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uWho;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { vec3 v = -vViewPosition; float d = length(v), L = length(uWho.xyz), keep = smoothstep(0.45, 1.25, d); vec3 a = uWho.xyz / max(L, 0.01); float t = dot(v, a);
        if (uWho.w > 0.0 && t > 0.0 && t < L - 0.75) keep = min(keep, mix(1.0, 0.16, uWho.w * (1.0 - smoothstep(0.42, 0.8, length(v - a * t) / (0.35 + 0.65 * t / L)))));
        if (keep < 0.99) { ivec2 q = ivec2(mod(gl_FragCoord.xy, 4.0)); int i = q.x + q.y * 4; float B[16] = float[16](0.03, 0.53, 0.16, 0.66, 0.78, 0.28, 0.91, 0.41, 0.22, 0.72, 0.09, 0.59, 0.97, 0.47, 0.84, 0.34); if (B[i] > keep) discard; } }`); };
  m.customProgramCacheKey = () => 'melts' + key; m.needsUpdate = true; return m;
}
export function meltAll(o: THREE.Object3D) { o.traverse((c) => { const m = (c as THREE.Mesh).material; if (m) for (const q of Array.isArray(m) ? m : [m]) melts(q); }); }
const v = new THREE.Vector3();
export function meltFor(cam: THREE.Camera, x: number, y: number, z: number, on: boolean) { cam.updateMatrixWorld(); v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); WHO.value.set(v.x, v.y, v.z, on ? 1 : 0); }
