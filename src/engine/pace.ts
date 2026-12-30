/**
 * Keeps the game smooth on a slow machine: when frames come late, the 3D picture is drawn a tenth smaller (never under 65%);
 * when all has been well for a while it tries a step up again. A step up that does not hold makes it wait longer before the
 * next try, so the picture never flickers between two sizes.
 */
export class Pace {
  scale = 1; on = true; private sum = 0; private n = 0; private good = 0; private wait = 8; private tried = 99;
  /** ms since the last frame; true when the size has just changed */
  tick(ms: number): boolean {
    if (!this.on || ms <= 0 || ms > 250) return false; // (another tab, a loading screen)
    this.sum += ms; this.n++; if (this.sum < 1200) return false; const avg = this.sum / this.n; this.tried += this.sum / 1000; this.good += this.sum / 1000; this.sum = this.n = 0;
    if (avg > 19.5) { this.good = 0; if (this.scale <= 0.65) return false; if (this.tried < 6) this.wait = Math.min(120, this.wait * 2); this.scale = Math.max(0.65, Math.round((this.scale - 0.1) * 100) / 100); return true; }
    if (avg > 17.6) { this.good = 0; return false; }
    if (this.scale < 1 && this.good > this.wait) { this.good = 0; this.tried = 0; this.scale = Math.min(1, Math.round((this.scale + 0.1) * 100) / 100); return true; }
    return false;
  }
}
