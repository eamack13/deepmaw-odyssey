// How the war finds its way: a map of what every ten metres of ground costs a tank (roads cheap, slopes and woods dear,
// houses, rocks and cliffs shut), and the cheapest way across it, straightened into a few long lines. Wrecks, places a
// tank got stuck and ground the enemy has been shooting into are added as the battle goes. Pure data: tested in Node.
import { SIZE, HALF, heightAt, distToPolyline, forestAt, mulberry, type Terrain } from '../terrain';

export const G = 240, STEP = SIZE / G, SHUT = 1e6;
export interface Lump { x: number; z: number; r: number }
export class Nav {
  readonly cost = new Float32Array(G * G);
  /** wrecks and standing tanks; places somebody got stuck (until when); ground under fire, for each side */
  private lumps = new Float32Array(G * G); private bad = new Map<number, number>(); readonly heat = [new Float32Array(G * G), new Float32Array(G * G)];
  private D = new Float32Array(G * G); private from = new Int32Array(G * G); private seen = new Uint32Array(G * G); private done = new Uint32Array(G * G); private gen = 0; private hf = new Float32Array(G * G * 2); private hk = new Int32Array(G * G * 2); private hn = 0;
  private deck = new Map<number, number>(); private swells = new Map<number, Float32Array>(); private next = 0;
  constructor(public T: Terrain, rocks: Lump[] = []) {
    const road = new Uint8Array(G * G);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const [x, z] = this.at(j * G + i), h = heightAt(T, x, z), s = Math.max(Math.abs(heightAt(T, x + 7, z) - heightAt(T, x - 7, z)), Math.abs(heightAt(T, x, z + 7) - heightAt(T, x, z - 7))) / 14;
      const rd = distToPolyline(x, z, T.road).d; let c = 1 + s * 5 + (s > 0.4 ? 5 : 0);
      if (rd < 8) road[j * G + i] = 1;
      // a bank can climb five metres inside one square and hardly show at its middle: look at its four quarters as well
      let bank = 0; if (rd >= 9) for (const [ox, oz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) bank = Math.max(bank, Math.hypot(heightAt(T, x + ox + 2.5, z + oz) - heightAt(T, x + ox - 2.5, z + oz), heightAt(T, x + ox, z + oz + 2.5) - heightAt(T, x + ox, z + oz - 2.5)) / 5);
      if (bank > 0.45) c += 4; if (bank > 0.72) c = SHUT; if (s > 0.64 || Math.max(Math.abs(x), Math.abs(z)) > HALF - 60) c = SHUT; else if (c === SHUT) { /* the bank */ } else if (rd < 9) c = 0.62; else { c += forestAt(T, x, z) * 2; if (h < T.waterY + 0.6) c += 6; }
      this.cost[j * G + i] = c;
    }
    // a bridge is a corridor one tank wide: open down its middle, shut either side (its ends stay open)
    T.bridges.forEach((b, n) => {
      const e = b.len / 2; for (let k = 0; k < G * G; k++) { const [a, o] = this.along(b, ...this.at(k)); if (Math.abs(o) < 15 && Math.abs(a) < e + 10) { this.cost[k] = SHUT; road[k] = 0; } }
      for (let a = -e - 14; a <= e + 14; a += 2) { const k = this.cell(b.x + Math.sin(b.rot) * a, b.z + Math.cos(b.rot) * a); road[k] = 1; this.cost[k] = 0.62; this.deck.set(k, n); }
    });
    for (const v of T.villages) for (const h of v.houses) this.disc(h.x, h.z, Math.hypot(h.w, h.d) / 2 + 3, (k) => { if (!road[k]) this.cost[k] = SHUT; });
    for (const r of rocks) this.disc(r.x, r.z, r.r + 3, (k) => { if (!road[k]) this.cost[k] = SHUT; });
  }
  private along(b: { x: number; z: number; rot: number }, x: number, z: number): [number, number] { const s = Math.sin(b.rot), c = Math.cos(b.rot), dx = x - b.x, dz = z - b.z; return [dx * s + dz * c, dx * c - dz * s]; }
  /** on a bridge (or right at its end)? */
  onBridge(x: number, z: number) { return this.T.bridges.some((b) => { const [a, o] = this.along(b, x, z); return Math.abs(o) < 7 && Math.abs(a) < b.len / 2 + 14; }); }
  /** a place only a bridge can trap a tank in: underneath it by the water (the way out is sideways), or on the bank against the outside of its railing (back to the road). Null anywhere else. */
  under(x: number, y: number, z: number): { x: number; z: number } | null { for (const b of this.T.bridges) { const [a, o] = this.along(b, x, z); if (Math.abs(a) < b.len / 2 + 8 && ((Math.abs(o) < 9 && y < b.y - 0.5) || (Math.abs(o) < 18 && y < b.y - 2))) { const s = (o >= 0 ? 1 : -1) * 27; /* (in the water close beside it as well: the abutment is a wall) */ return { x: b.x + Math.sin(b.rot) * a + Math.cos(b.rot) * s, z: b.z + Math.cos(b.rot) * a - Math.sin(b.rot) * s }; } const e = b.len / 2; if (Math.abs(o) > 3.2 && Math.abs(o) < 11 && Math.abs(a) > e - 18 && Math.abs(a) < e + 9) { const q = Math.sign(a) * (e + 20), s = o * 1.4; return { x: b.x + Math.sin(b.rot) * q + Math.cos(b.rot) * s, z: b.z + Math.cos(b.rot) * q - Math.sin(b.rot) * s }; } } return null; }
  private disc(x: number, z: number, r: number, f: (k: number) => void) { const n = Math.ceil(r / STEP), c = this.cell(x, z), ci = c % G, cj = Math.floor(c / G); for (let j = Math.max(0, cj - n); j <= Math.min(G - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(G - 1, ci + n); i++) { const k = j * G + i, [a, b] = this.at(k); if (Math.hypot(a - x, b - z) < Math.max(r, STEP * 0.5)) f(k); } }
  cell(x: number, z: number) { const q = (v: number) => Math.max(0, Math.min(G - 1, Math.floor((v + HALF) / STEP))); return q(z) * G + q(x); }
  at(k: number): [number, number] { return [-HALF + ((k % G) + 0.5) * STEP, -HALF + (Math.floor(k / G) + 0.5) * STEP]; }
  /** how much there is to hide in here, 0..1 */
  cover(x: number, z: number) { return forestAt(this.T, x, z); }
  shut(x: number, z: number) { return this.cost[this.cell(x, z)] >= SHUT; }
  /** called every second or two: where the wrecks and the standing tanks are now; old fire cools */
  refresh(now: number, lumps: Lump[]) { this.lumps.fill(0); for (const l of lumps) this.disc(l.x, l.z, l.r, (k) => { this.lumps[k] = 9; }); for (const [k, t] of this.bad) if (t < now) this.bad.delete(k); for (const H of this.heat) for (let k = 0; k < H.length; k++) if (H[k]) H[k] = H[k] < 0.2 ? 0 : H[k] * 0.86; }
  /** somebody got stuck here: keep out for a while */
  avoid(x: number, z: number, until: number) { this.bad.set(this.cell(x, z), until); }
  /** a shell came down on this side's tanks here */
  underFire(team: 0 | 1, x: number, z: number) { this.disc(x, z, 32, (k) => { this.heat[team][k] = Math.min(9, this.heat[team][k] + 3); }); }
  /** the nearest ground a tank can stand on */
  openNear(x: number, z: number): [number, number] { if (!this.shut(x, z)) return [x, z]; for (let r = STEP; r < 120; r += STEP) for (let a = 0; a < 12; a++) { const p = x + Math.cos(a * 0.5236) * r, q = z + Math.sin(a * 0.5236) * r; if (!this.shut(p, q)) return [p, q]; } return [x, z]; }
  /** can a tank drive straight from here to there without paying more than `most` a metre? */
  straight(ax: number, az: number, bx: number, bz: number, most = 4) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 5); for (let i = 1; i <= n; i++) { const k = this.cell(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n); if (this.cost[k] + this.lumps[k] > most || this.bad.has(k)) return false; } return true; }
  /** at most one search in this many seconds, over every crew */
  ticket(now: number) { if (now < this.next) return false; this.next = now + 0.05; return true; }
  private swell(lane: number) {
    let L = this.swells.get(lane); if (L) return L; L = new Float32Array(G * G); this.swells.set(lane, L); const R = mulberry(lane * 97 + 3), px = R() * 6.28, py = R() * 6.28;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) L[j * G + i] = 1 + 0.55 * (lane ? 0.5 + 0.5 * Math.sin(i / 17 + px) * Math.cos(j / 24 + py) : 0); return L;
  }
  private push(f: number, k: number) { const F = this.hf, K = this.hk; let i = this.hn++; while (i) { const p = (i - 1) >> 1; if (F[p] <= f) break; F[i] = F[p]; K[i] = K[p]; i = p; } F[i] = f; K[i] = k; }
  private pop() { const F = this.hf, K = this.hk, top = K[0], f = F[--this.hn], k = K[this.hn]; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= this.hn) break; if (c + 1 < this.hn && F[c + 1] < F[c]) c++; if (F[c] >= f) break; F[i] = F[c]; K[i] = K[c]; i = c; } F[i] = f; K[i] = k; return top; }
  /** the way from a to b, as a few points to drive through; `lane` picks which way round a crew prefers, `team` whose losses to go round */
  path(ax: number, az: number, bx: number, bz: number, lane = 0, team?: 0 | 1): [number, number][] {
    [bx, bz] = this.openNear(bx, bz); const s = this.cell(ax, az), e = this.cell(bx, bz), ex = e % G, ey = Math.floor(e / G), g = ++this.gen, { D, from, seen, done, cost, lumps, bad } = this, L = this.swell(lane), H = team === undefined ? null : this.heat[team];
    const price = (k: number) => (cost[k] >= SHUT ? SHUT : (cost[k] + lumps[k] + (H ? H[k] : 0) + (bad.size && bad.has(k) ? 60 : 0)) * L[k]); this.hn = 0; D[s] = 0; from[s] = -1; seen[s] = g; this.push(0, s);
    while (this.hn) {
      const k = this.pop(); if (done[k] === g) continue; done[k] = g; if (k === e) break; const x = k % G, y = (k / G) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= G || ny >= G) continue; const n = ny * G + nx; if (done[n] === g) continue;
        const d = D[k] + price(n) * (dx && dy ? 1.414 : 1); if (seen[n] !== g || d < D[n]) { D[n] = d; from[n] = k; seen[n] = g; this.push(d + Math.sqrt((ex - nx) * (ex - nx) + (ey - ny) * (ey - ny)) * 0.62, n); } // (never more than the cheapest road costs, so the way found is the cheapest)
      }
    }
    if (done[e] !== g) return [[bx, bz]];
    const way: number[] = []; for (let k = e; k >= 0; k = from[k]) way.push(k); way.reverse();
    // straighten: from each corner, look along the line as far as it stays as cheap as the way itself
    const line = (a: number, b: number) => { const x0 = a % G, y0 = (a / G) | 0, x1 = b % G, y1 = (b / G) | 0, d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d * 1.5); let c = 0; for (let i = 1; i <= n; i++) { const p = price(Math.round(y0 + ((y1 - y0) * i) / n) * G + Math.round(x0 + ((x1 - x0) * i) / n)); if (p >= SHUT) return Infinity; c += p; } return (c / n) * d; };
    const out: [number, number][] = []; for (let i = 0; i < way.length - 1;) {
      // over a bridge: line up with it, and straight across down the middle
      const n = this.deck.get(way[i + 1]); if (n !== undefined) { const B = this.T.bridges[n]; let j = i + 1; while (j + 1 < way.length && this.deck.get(way[j + 1]) === n) j++; const a0 = this.along(B, ...this.at(way[i]))[0], a1 = this.along(B, ...this.at(way[j]))[0], end = (a: number): [number, number] => [B.x + Math.sin(B.rot) * a, B.z + Math.cos(B.rot) * a], e = B.len / 2 + 15; if (Math.abs(a0) > B.len / 2) out.push(end(Math.sign(a0) * e)); if (Math.abs(a1) > B.len / 2) out.push(end(Math.sign(a1) * e)); else out.push(end(a1)); i = j; continue; }
      let j = i + 1; for (let k = i + 2; k < way.length && k < i + 16 && !this.deck.has(way[k]); k++) { if (line(way[i], way[k]) > (D[way[k]] - D[way[i]]) * 1.06 + 0.3) break; j = k; } out.push(this.at(way[j])); i = j; }
    if (out.length) out[out.length - 1] = [bx, bz]; else out.push([bx, bz]); return out;
  }
}
