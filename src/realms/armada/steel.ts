// What the Armada is made of: one steel, weathered where it is drawn. Plates and rivets, streaks of rust under every edge,
// salt near the water, wet to the height the waves reach. No texture to load, and no two ships alike.
import * as THREE from 'three';

export const NOISE = `float h13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y), mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
/** `rust` 0 new .. 1 ruin; `salt` 0..1: the ghosts, all white; `lit`: a little light of its own, for things that shouldn't be there */
export function steel(o: { rust?: number; salt?: number; lit?: number; seed?: number; rough?: number; /** how fine the plating is drawn: under 1 for the giants */ k?: number } = {}) {
  const u = { uRust: { value: o.rust ?? 0.25 }, uSalt: { value: o.salt ?? 0 }, uSeed: { value: o.seed ?? 0 }, uWet: { value: 1 }, uHeat: { value: 0 }, uK: { value: o.k ?? 1 } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.62, metalness: 0.35, side: THREE.DoubleSide }); if (o.lit) { m.emissive.set('#9fd8c8'); m.emissiveIntensity = o.lit; }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo; varying vec3 vLn; varying float vWy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLo = position; vLn = normal; vWy = (modelMatrix * vec4(position, 1.0)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLo; varying vec3 vLn; varying float vWy; uniform float uRust; uniform float uSalt; uniform float uSeed; uniform float uWet; uniform float uHeat; uniform float uK; float gWet; float gRust;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 p = vLo * uK + uSeed * 17.0; float wall = smoothstep(0.75, 0.4, abs(vLn.y)), side = step(abs(vLn.z), abs(vLn.x)), along = mix(p.x, p.z, side), px = fwidth(along) + fwidth(p.y);
        // plates: 3.1 m by 1.15 m, laid like bricks; the seam is a dark line with a lighter lip, and fades before it can shimmer
        float row = floor(p.y / 1.15), a = (along + mod(row, 2.0) * 1.55) / 3.1, sx = abs(fract(a) - 0.5) * 3.1, sy = abs(fract(p.y / 1.15) - 0.5) * 1.15, seam = max(smoothstep(1.55 - 0.05, 1.55 - 0.015, sx), smoothstep(0.575 - 0.05, 0.575 - 0.015, sy)) * wall * smoothstep(0.35, 0.05, px);
        float tone = h13(vec3(floor(a), row, side * 3.0 + uSeed)); diffuseColor.rgb *= 1.0 + (tone - 0.5) * 0.16 * wall; diffuseColor.rgb *= 1.0 - seam * 0.32;
        // grime in the large, then rust: blots, and streaks that run down from them
        float big = n3(p * 0.21), blot = n3(p * vec3(0.9, 0.7, 0.9) + 7.0) * 0.6 + n3(p * vec3(2.7, 2.1, 2.7)) * 0.27 + n3(p * 8.0) * 0.13, run = n3(vec3(along * 2.6, p.y * 0.22, side * 9.0 + uSeed)) * 0.62 + n3(vec3(along * 7.0, p.y * 0.35, 3.0)) * 0.38;
        gRust = clamp(smoothstep(0.74 - uRust * 0.36, 1.0 - uRust * 0.24, blot * 0.6 + big * 0.4) + wall * smoothstep(0.86 - uRust * 0.34, 1.0 - uRust * 0.2, run + big * 0.18) * 0.8, 0.0, 1.0);
        vec3 rust = mix(vec3(0.052, 0.024, 0.016), vec3(0.17, 0.066, 0.028), n3(p * 2.3) * 0.6 + n3(p * 9.0) * 0.4); diffuseColor.rgb = mix(diffuseColor.rgb * (0.84 + 0.3 * big), rust, gRust * 0.8);
        float salt = uSalt * (0.7 + 0.5 * n3(p * 1.7)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.68, 0.68), clamp(salt, 0.0, 1.0));
        gWet = uWet * smoothstep(3.2, 0.4, vWy + n3(vec3(along * 0.5, 0.0, uSeed)) * 1.6) * (1.0 - uSalt); diffuseColor.rgb *= 1.0 - gWet * 0.45; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, 0.95, gRust), 0.16, gWet * 0.8);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - gRust * 0.85;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.30, 0.05) * uHeat * smoothstep(0.66, 0.86, n3(vLo * 0.42 + uSeed) * 0.7 + n3(vLo * 1.9) * 0.3) * (0.4 + n3(vLo * 5.0)) * 1.9;');
  };
  return Object.assign(m, { u });
}
export type Steel = ReturnType<typeof steel>;
