// Packages the single-file build as play/DeepmawOdyssey.zip: unzip, double-click DeepmawOdyssey.html, play.
// Every texture and model is embedded in the HTML as a data: URL, so nothing is fetched from disk or the network
// (browsers block file:// loads of separate files). Verified by tests/e2e/zip-check.cjs.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const html = path.join(ROOT, 'play', 'DeepmawOdyssey.html');
const out = path.join(ROOT, 'play', 'DeepmawOdyssey.zip');
if (!fs.existsSync(html)) { console.error('Build first: play/DeepmawOdyssey.html is missing'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dmo-pack-'));
const dir = path.join(tmp, 'DeepmawOdyssey');
fs.mkdirSync(dir);
fs.copyFileSync(html, path.join(dir, 'DeepmawOdyssey.html'));
fs.writeFileSync(path.join(dir, 'How to play.txt'), [
  'Deepmaw: Odyssey',
  '',
  'Double-click DeepmawOdyssey.html. It opens in your web browser and plays straight away:',
  'no install, no server, no internet needed. Your progress saves automatically in that browser.',
  '',
  'Best in Chrome, Safari or Firefox on a Mac. If the 3D city feels slow, open the menu (Esc) and set Quality to low.',
  '',
  'Controls in the 3D city: WASD walk, arrow keys (or drag) turn the camera, Space jumps, E talks, Esc is the menu.',
  '',
].join('\n'));
fs.rmSync(out, { force: true });
execFileSync('zip', ['-q', '-X', '-r', '-9', out, 'DeepmawOdyssey'], { cwd: tmp });
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`play/DeepmawOdyssey.zip  ${(fs.statSync(out).size / 1024 / 1024).toFixed(2)} MB`);
