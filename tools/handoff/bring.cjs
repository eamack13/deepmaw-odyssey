// Brings a game that was worked on alone back into the whole.  node tools/handoff/bring.cjs <game> [branch, default game/<game>] [--dry]
// Takes only that game's own files. Where the whole changed the same file meanwhile, the two are merged, and a clash is named.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync, spawnSync } = require('child_process'), GAMES = require('./games.cjs');
const [id, name] = process.argv.slice(2).filter((a) => !a.startsWith('--')), dry = process.argv.includes('--dry'), g = GAMES.find((x) => x.id === id);
if (!g) { console.error('Which game? ' + GAMES.map((x) => x.id).join(', ')); process.exit(2); }
const R = path.join(__dirname, '../..'), branch = name || 'game/' + id, git = (...a) => execFileSync('git', a, { cwd: R, maxBuffer: 1 << 28 }), lines = (b) => b.toString().split('\n').filter(Boolean);
if (!branch.startsWith('local:')) git('fetch', '-q', 'origin', branch); const tip = branch.startsWith('local:') ? branch.slice(6) : lines(git('rev-parse', 'FETCH_HEAD'))[0], out = lines(git('log', '-1', '--format=%H', tip, '--', 'tools/from.json'))[0];
// start from the last thing both sides knew: the copy that was made for the game, or the last time it came home, whichever is later
const LOG = path.join(R, 'tools/handoff/home.json'), log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : {}, before = (a, b) => spawnSync('git', ['merge-base', '--is-ancestor', a, b], { cwd: R }).status === 0;
const root = log[id] && before(log[id], tip) && before(out, log[id]) ? log[id] : out;
if (JSON.parse(git('show', `${root}:tools/from.json`)).game !== id) throw new Error(`${branch} is not ${id}`);
const mine = [...g.own, ...g.story.map((s) => `src/story/${s}.ts`), `src/assets/${id}/`, `tests/unit/${id}-`, `tests/e2e/scenarios/${id}-`], own = (f) => mine.some((m) => (/[/-]$/.test(m) ? f.startsWith(m) : f === m));
const at = (ref, f) => { const r = spawnSync('git', ['show', `${ref}:${f}`], { cwd: R, maxBuffer: 1 << 28 }); return r.status ? null : r.stdout; }, same = (a, b) => (!a || !b ? a === b : a.equals(b));
const count = { taken: 0, merged: 0, removed: 0 }, clash = [], left = [];
for (const f of lines(git('diff', '--name-only', '--no-renames', root, tip))) {
  if (!own(f)) { if (f.startsWith('src/') && f !== 'src/main.ts' && !f.startsWith('src/standalone/')) left.push(f); continue; }
  const was = at(root, f), now = at(tip, f), p = path.join(R, f), here = fs.existsSync(p) ? fs.readFileSync(p) : null; if (same(here, now)) continue;
  if (same(here, was)) { if (now) { count.taken++; if (!dry) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, now); } } else { count.removed++; if (!dry) fs.rmSync(p); } continue; }
  if (!was || !now || !here || !/\.(ts|js|cjs|md|json)$/.test(f)) { clash.push(f + ' (changed in both; left as it is here)'); continue; }
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'bring-')), w = (n, b) => { fs.writeFileSync(path.join(t, n), b); return path.join(t, n); }, r = spawnSync('git', ['merge-file', '-p', '-L', 'whole', '-L', 'before', '-L', id, w('a', here), w('b', was), w('c', now)], { maxBuffer: 1 << 28 });
  if (r.status) clash.push(f + ' (marked with <<<<<<<)'); else count.merged++; if (!dry) fs.writeFileSync(p, r.stdout); fs.rmSync(t, { recursive: true });
}
console.log(`${g.name}: ${count.taken} files taken, ${count.merged} merged, ${count.removed} removed${dry ? ' (nothing written: --dry)' : ''}.`);
if (clash.length) console.log('Clashes to settle by hand:\n' + clash.map((f) => '  ' + f).join('\n'));
if (left.length) console.log('Changed in shared copies, NOT taken (see Asks):\n' + left.map((f) => '  ' + f).join('\n'));
const md = String(at(tip, 'GAME.md')), i = md.indexOf('## What changed'); if (i >= 0) console.log('\n' + md.slice(i));
if (clash.length) process.exitCode = 1; else if (!dry) fs.writeFileSync(LOG, JSON.stringify({ ...log, [id]: tip }, null, 1) + '\n');
