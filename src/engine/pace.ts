/**
 * Keeps the game smooth on a slow machine: when frames come late, the 3D picture is drawn a tenth smaller (never under 65%);
 * if that is not enough, the worlds that can draw less do (`ease`: 0, 1 or 2 steps: shorter grass, nearer painted trees, fewer
 * shadow maps, no edge smoothing). When all has been well for a while it tries a step up again. A step up that does not hold makes
 * it wait longer before the next try, so the picture never flickers between two sizes.
 */
export class Pace {
  scale = 1; ease = 0; on = true; private sum = 0; private n = 0; private good = 0; private wait = 8; private tried = 99;
  /** ms since the last frame; true when something has just changed */
  tick(ms: number): boolean {
    if (!this.on || ms <= 0 || ms > 600) return false; // (another tab, a loading screen)
    this.sum += ms; this.n++; if (this.sum < 1200) return false; const avg = this.sum / this.n; this.tried += this.sum / 1000; this.good += this.sum / 1000; this.sum = this.n = 0;
    if (avg > 19.5) {
      this.good = 0; if (this.scale <= 0.65 && this.ease >= 2) return false; if (this.tried < 6) this.wait = Math.min(120, this.wait * 2);
      // a machine far behind does not have to walk down one step at a time
      const far = avg > 30; if (this.scale > 0.65) this.scale = Math.max(0.65, Math.round((this.scale - (far ? 0.2 : 0.1)) * 100) / 100); else this.ease++; if (far && this.ease < 1) this.ease = 1; return true;
    }
    if (avg > 17.6) { this.good = 0; return false; }
    if ((this.scale < 1 || this.ease) && this.good > this.wait) { this.good = 0; this.tried = 0; if (this.ease) this.ease--; else this.scale = Math.min(1, Math.round((this.scale + 0.1) * 100) / 100); return true; }
    return false;
  }
}
/** the one the worlds without their own share (the city, the sky, the fair); the game's loop feeds it. Off in the browser tests, which draw in software */
export const common = Object.assign(new Pace(), { on: typeof navigator !== 'undefined' && !navigator.webdriver });
