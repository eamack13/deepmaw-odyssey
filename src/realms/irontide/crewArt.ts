// The Maus's crew, drawn as ink-and-wash service portraits: a mantis shrimp, a flatfish, a four-eyed fish, a toadfish.
import type { Skill } from '../../systems/irontide';

const TAU = Math.PI * 2, INK = '#2a2018';
export function drawCrew(x: CanvasRenderingContext2D, id: Skill, cx: number, cy: number, s: number, t: number) {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = 2.2;
  const shape = (fill: string, f: () => void, line = true) => { x.beginPath(); f(); x.fillStyle = fill; x.fill(); if (line) x.stroke(); };
  const oval = (fill: string, a: number, b: number, rx: number, ry: number, r = 0, line = true) => shape(fill, () => x.ellipse(a, b, rx, ry, r, 0, TAU), line);
  const eye = (a: number, b: number, r: number, look = 0) => { oval('#f4ecd4', a, b, r, r); oval(INK, a + look * r * 0.3 + Math.sin(t * 0.7) * r * 0.15, b, r * 0.5, r * 0.55, 0, false); oval('#fff', a + look * r * 0.3 - r * 0.15, b - r * 0.25, r * 0.16, r * 0.16, 0, false); if ((t + r + a) % 4.7 < 0.12) oval('#b08a6a', a, b, r, r); };
  const bob = Math.sin(t * 1.5 + s) * 1.2;
  // the uniform: a leather coat with its collar turned up
  shape('#4a3828', () => { x.moveTo(-46, 62); x.quadraticCurveTo(-44, 26, -16, 20); x.lineTo(16, 20); x.quadraticCurveTo(44, 26, 46, 62); x.closePath(); });
  shape('#6a5038', () => { x.moveTo(-18, 18); x.lineTo(-26, 38); x.lineTo(-4, 50); x.lineTo(0, 30); x.closePath(); }); shape('#6a5038', () => { x.moveTo(18, 18); x.lineTo(26, 38); x.lineTo(4, 50); x.lineTo(0, 30); x.closePath(); });
  for (const y of [48, 57]) oval('#b08a3a', 9, y, 2.2, 2.2);
  x.translate(0, bob);
  if (id === 'loader') { // Pocket: every colour there is, eyes on stalks, fists folded and ready
    for (const q of [-1, 1]) { x.save(); x.scale(q, 1); shape('#d8583a', () => { x.moveTo(20, 34); x.quadraticCurveTo(44, 30, 42, 8); x.quadraticCurveTo(36, 14, 32, 10); x.quadraticCurveTo(34, 24, 16, 26); x.closePath(); }); oval('#e8a040', 38, 4, 8, 7, 0.4); x.restore(); }
    shape('#3a9a78', () => { x.moveTo(-20, 26); x.quadraticCurveTo(-26, -20, 0, -26); x.quadraticCurveTo(26, -20, 20, 26); x.closePath(); });
    for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-20 + i, 2 + i * 7); x.quadraticCurveTo(0, 10 + i * 7, 20 - i, 2 + i * 7); x.strokeStyle = 'rgba(20,50,44,0.55)'; x.stroke(); } x.strokeStyle = INK;
    for (const q of [-1, 1]) { x.beginPath(); x.moveTo(q * 6, -22); x.lineTo(q * 14, -38); x.lineWidth = 5; x.strokeStyle = '#2a7a5e'; x.stroke(); x.lineWidth = 2.2; x.strokeStyle = INK; oval('#c86ad0', q * 15, -42, 9, 7, q * 0.5); x.beginPath(); x.moveTo(q * 15 - 8, -42 - q * 4); x.lineTo(q * 15 + 8, -42 + q * 4); x.stroke(); x.beginPath(); x.moveTo(q * 5, -20); x.quadraticCurveTo(q * 34, -30 + Math.sin(t * 2 + q) * 4, q * 46, -14); x.strokeStyle = '#d8583a'; x.stroke(); x.strokeStyle = INK; }
    oval('#e8c060', 0, -8, 5, 3); shape('#5a5a48', () => { x.arc(0, -20, 13, Math.PI, TAU); x.closePath(); });
  } else if (id === 'driver') { // Dab: a flatfish, both eyes on the one side, goggles pushed up
    shape('#b8925a', () => { x.moveTo(-34, 4); x.quadraticCurveTo(-28, -36, 6, -36); x.quadraticCurveTo(40, -30, 36, 4); x.quadraticCurveTo(22, 28, 0, 28); x.quadraticCurveTo(-24, 26, -34, 4); x.closePath(); });
    for (let i = 0; i < 12; i++) { const a = Math.PI + (i / 11) * Math.PI; x.beginPath(); x.moveTo(Math.cos(a) * 34 + 1, -2 + Math.sin(a) * 33); x.lineTo(Math.cos(a) * 41 + 1, -2 + Math.sin(a) * 40); x.stroke(); }
    for (const [a, b, r] of [[-20, 8, 4], [-8, 18, 3], [22, 12, 5], [26, -8, 3], [-24, -8, 3]]) oval('rgba(92,64,34,0.5)', a, b, r, r * 0.8, 0, false);
    eye(-6, -12, 9, 0.6); eye(16, -16, 7.5, 0.6); x.beginPath(); x.moveTo(-14, 12); x.quadraticCurveTo(-2, 9, 8, 15); x.stroke();
    x.lineWidth = 4; x.strokeStyle = '#3a2a1c'; x.beginPath(); x.moveTo(-32, -10); x.quadraticCurveTo(0, -40, 36, -12); x.stroke(); x.lineWidth = 2.2; x.strokeStyle = INK; oval('#8ab0b8', -4, -31, 8, 5.5, -0.1); oval('#8ab0b8', 14, -31, 8, 5.5, 0.1);
  } else if (id === 'gunner') { // Squint: a four-eyed fish; one pair for the sky, one for the ground
    shape('#7a98a0', () => { x.moveTo(-26, 24); x.quadraticCurveTo(-34, -8, -14, -26); x.quadraticCurveTo(0, -34, 14, -26); x.quadraticCurveTo(34, -8, 26, 24); x.closePath(); });
    shape('#c8d0c0', () => { x.moveTo(-20, 26); x.quadraticCurveTo(-18, 6, 0, 6); x.quadraticCurveTo(18, 6, 20, 26); x.closePath(); });
    for (const q of [-1, 1]) { oval('#dfe8d8', q * 15, -20, 12, 14); oval(INK, q * 15, -27, 3.6, 3.2, 0, false); oval(INK, q * 15, -13, 3.6, 3.2, 0, false); x.beginPath(); x.moveTo(q * 15 - 12, -20); x.lineTo(q * 15 + 12, -20); x.lineWidth = 3.2; x.stroke(); x.lineWidth = 2.2; }
    x.beginPath(); x.moveTo(-9, 15); x.quadraticCurveTo(0, 11, 9, 15); x.stroke(); shape('#4a4438', () => { x.moveTo(-22, -34); x.quadraticCurveTo(0, -52, 22, -34); x.lineTo(30, -31); x.quadraticCurveTo(0, -40, -22, -31); x.closePath(); });
  } else { // Morse: a toadfish, all mouth, whiskers, and headphones; he hums
    shape('#7a6a4a', () => { x.moveTo(-40, 14); x.quadraticCurveTo(-38, -28, 0, -30); x.quadraticCurveTo(38, -28, 40, 14); x.quadraticCurveTo(20, 32, 0, 32); x.quadraticCurveTo(-20, 32, -40, 14); x.closePath(); });
    for (const [a, b, r] of [[-22, -14, 5], [8, -22, 4], [26, -6, 5], [-4, -10, 3]]) oval('rgba(50,40,24,0.45)', a, b, r, r * 0.7, 0, false);
    const hum = 2 + Math.max(0, Math.sin(t * 5)) * 3; shape('#5a2a26', () => { x.moveTo(-30, 10); x.quadraticCurveTo(0, 6 - hum, 30, 10); x.quadraticCurveTo(0, 16 + hum, -30, 10); x.closePath(); });
    for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 8, 19); x.lineTo(i * 9, 27 + Math.sin(t * 3 + i) * 1.5); x.stroke(); }
    eye(-15, -12, 6.5, 0.2); eye(15, -12, 6.5, 0.2); x.lineWidth = 5; x.strokeStyle = '#3a3430'; x.beginPath(); x.arc(0, -4, 38, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); x.lineWidth = 2.2; x.strokeStyle = INK; for (const q of [-1, 1]) oval('#2e2a28', q * 38, -10, 7, 11);
  }
  x.restore();
}
