// Packs the built game: unzip, double-click, play. Everything is inside the one file.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), N = 'Skyward', R = path.join(__dirname, '../play'), t = fs.mkdtempSync(path.join(os.tmpdir(), 'pack-')), out = path.join(R, N + '.zip');
fs.mkdirSync(path.join(t, N)); fs.copyFileSync(path.join(R, N + '.html'), path.join(t, N, N + '.html'));
fs.writeFileSync(path.join(t, N, 'How to play.txt'), "Skyward (paper plane and nest defense)\n\nDouble-click the .html file. It opens in your browser and plays by itself: no install and no internet needed.\nIt saves in that browser, apart from every other game.\nIf it feels slow, press Esc and set Quality to low.\n");
fs.rmSync(out, { force: true }); execFileSync('zip', ['-q', '-X', '-r', '-9', out, N], { cwd: t }); fs.rmSync(t, { recursive: true }); console.log('play/' + N + '.zip ' + (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');
