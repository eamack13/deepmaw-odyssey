// Jump about on the clutter for long enough and you'll come down in some corner that fits you exactly and has no way out. So if there
// isn't one step he can take, he takes a bigger one: to the nearest place he can stand and move, not higher than he could climb.
import type { Body } from '../../../engine/thirdPerson';

export function free(b: Body, far = 2): boolean {
  if (!b.grounded || b.canMoveAnywhere()) return false; const { x, y, z } = b;
  for (let r = 0.1; r <= far; r += 0.1) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r, g = b.footGround(nx, nz, y + 0.5); if (g === null || g < y - 1.6) continue;
    b.x = nx; b.z = nz; b.y = g; if (b.canStand(nx, nz) && b.canMoveAnywhere()) return true;
  }
  b.x = x; b.y = y; b.z = z; return false;
}
