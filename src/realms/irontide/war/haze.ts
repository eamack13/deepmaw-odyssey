// Air with depth. One fog the same at every height washes the land out from a plane and leaves the valley floor too clear
// from a tank. So there are two: a thin blue one that grows with distance, and a pale one that lies in the valley and thins
// out with height. It is written into three.js's own fog, so every material has it, and it is asked for by giving the fog a
// density below zero: no other realm does, and theirs is drawn exactly as before.
import * as THREE from 'three';

let done = false;
export function layHaze() {
  if (done) return; done = true; const C = THREE.ShaderChunk;
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying float vFogY;');
  C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vFogY = cameraPosition.y + dot(vec3(viewMatrix[1][0], viewMatrix[1][1], viewMatrix[1][2]), mvPosition.xyz);');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying float vFogY;');
  C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `
  #ifdef FOG_EXP2
  if (fogDensity < 0.0) {
    float k = -fogDensity, up = max(cameraPosition.y, 0.0), lo = max(vFogY, -20.0), dy = lo - up, H = 85.0, d = vFogDepth;
    float lie = abs(dy) < 1.0 ? exp(-up / H) : (exp(-up / H) - exp(-lo / H)) * H / dy, far = 1.0 - exp(-k * k * d * d * 0.62), low = 1.0 - exp(-d * k * 0.85 * lie * smoothstep(60.0, 700.0, d));
    gl_FragColor.rgb = mix(mix(gl_FragColor.rgb, fogColor * mix(vec3(0.86, 0.96, 1.10), vec3(1.0), far * far * 0.85), far), fogColor * vec3(1.06, 1.02, 0.96), low);
  } else
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );`);
}
