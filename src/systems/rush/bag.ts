// The quick mix: every game once, shuffled, then again. Plain dice give you the same game four times running (P9).
export function drawBag(bag: string[], all: string[], last: string, r: () => number): { game: string; bag: string[] } {
  let b = bag.filter((g) => all.includes(g));
  if (!b.length) { b = all.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (b.length > 1 && b[0] === last) { const j = 1 + Math.floor(r() * (b.length - 1)); [b[0], b[j]] = [b[j], b[0]]; } }
  return { game: b[0], bag: b.slice(1) };
}
