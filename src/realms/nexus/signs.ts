// Where a sign or a spoken line may sit on the screen: never off the edge, never under the name plate, the lamps or the menu.
export interface Box { x: number; y: number }
/** `x`,`y`: the middle of the box; `up`,`down`: how far it reaches above and below y */
export function placeSign(x: number, y: number, w: number, up: number, down: number, V: { w: number; h: number }, toast: { w: number; bottom: number } = { w: 0, bottom: 0 }): Box {
  const m = 12, half = Math.min(w, V.w - m * 2) / 2, X = Math.max(half + m, Math.min(V.w - half - m, x));
  const L = X - half, R = X + half, top = Math.max(m, L < 244 ? 110 : 0, R > V.w / 2 - 198 && L < V.w / 2 + 198 ? 68 : 0, R > V.w - 72 ? 62 : 0);
  const Y = Math.max(top + up, Math.min(V.h - down - m, y));
  const under = toast.w > 0 && R > V.w / 2 - toast.w / 2 && L < V.w / 2 + toast.w / 2 && Y - up < toast.bottom && Y + down > 100; // a message is showing: the sign steps below it
  return { x: X, y: under ? toast.bottom + up + 4 : Y };
}
export interface Rect { x: number; y: number; w: number; h: number }
/** where a name tag (its middle at `y`, `half` high each way) goes so that it doesn't print over something being said: under it, or over it when there's no room */
export function clearOf(x: number, y: number, w: number, half: number, said: Rect | null, bottom: number): number {
  if (!said || x + w / 2 <= said.x || x - w / 2 >= said.x + said.w || y + half <= said.y || y - half >= said.y + said.h) return y;
  const under = said.y + said.h + half + 6; return under + half <= bottom ? under : said.y - half - 6;
}
