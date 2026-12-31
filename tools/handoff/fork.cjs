// Gives a game its own copy of whatever it borrows from another game, in src/realms/<game>/own/, and points its files there.
//   node tools/handoff/fork.cjs [--check]      --check: say what is still borrowed, change nothing
const fs = require('fs'), path = require('path'), J = path.posix, G = require('./games.cjs'); process.chdir(path.join(__dirname, '../..'));
const check = process.argv.includes('--check'), isF = (f) => fs.existsSync(f) && fs.statSync(f).isFile(), walk = (p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).flatMap((f) => walk(J.join(p, f))) : [p]);
const own = (g) => [...g.own, ...g.story.map((s) => `src/story/${s}.ts`)].filter((m) => m.startsWith('src/')), of = (f) => G.find((g) => own(g).some((m) => (m.endsWith('/') ? f.startsWith(m) : f === m)))?.id ?? 'plug';
/** the plug: what joins a game to the hub. Everything else a game uses is its own. The city and the Refraction are one place, and stay joined */
const plug = (f, id) => of(f) === 'plug' || !f.startsWith('src/realms/') || /^src\/realms\/(deep|reveal)\//.test(f) || (id === 'refraction' && of(f) === 'hub') || (id === 'hub' && of(f) === 'refraction') || (of(f) === 'hub' && /\/(personPortrait|people|ui)\.ts$/.test(f) && id === 'plug');
const RX = /((?:from|import)\s*\(?\s*['"])(\.[^'"]+)(['"])/g, find = (f, m) => { const p = J.normalize(J.join(J.dirname(f), m.replace(/\?.*$/, ''))); return [p, p + '.ts', p + '.js'].find(isF); };
const ROOT = { hub: 'nexus' }, all = walk('src').filter((f) => f.endsWith('.ts')); let total = 0; const writes = []; // worked out from the originals first, written at the end, so nobody copies a copy
for (const g of G) {
  const home = `src/realms/${ROOT[g.id] ?? g.id}/own/`, name = (f) => home + f.replace(/^src\/realms\//, '').replace(/\//g, '-'), mine = all.filter((f) => of(f) === g.id && f.startsWith('src/')), copies = new Map(), q = [...mine];
  const scan = (f) => [...fs.readFileSync(f, 'utf8').matchAll(RX)].map((m) => find(f, m[2])).filter((d) => d && d.endsWith('.ts') && of(d) !== g.id && !plug(d, g.id));
  while (q.length) for (const d of scan(q.pop())) if (!copies.has(d)) { copies.set(d, name(d)); q.push(d); }
  if (!copies.size) continue; total += copies.size; console.log(`${g.id}: ${[...copies.keys()].map((f) => f.slice(11)).join(', ')}`); if (check) continue;
  const rewrite = (src, dst) => fs.readFileSync(src, 'utf8').replace(RX, (all, a, m, b) => { const d = find(src, m); if (!d) return src === dst ? all : a + rel(dst, J.normalize(J.join(J.dirname(src), m))) + b; if (!copies.has(d) && src === dst) return all; const tail = m.match(/\?.*$/)?.[0] ?? '', to = copies.get(d) ?? d; return a + rel(dst, /\.(ts|js)$/.test(to) && !/\.(ts|js)(\?|$)/.test(m) ? to.replace(/\.(ts|js)$/, '') : to) + tail + b; });
  const rel = (from, to) => { const r = J.relative(J.dirname(from), to); return r.startsWith('.') ? r : './' + r; };
  const out = [...copies].map(([s, d]) => [d, rewrite(s, d).replace(/(import\.meta\.glob\(\s*')(\.[^']+)/g, (_, a, m) => a + rel(d, J.normalize(J.join(J.dirname(s), m))))]), mod = mine.map((f) => [f, rewrite(f, f)]);
  writes.push(...out, ...mod);
}
for (const [f, t] of writes) if (!isF(f) || fs.readFileSync(f, 'utf8') !== t) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); }
if (check && total) { console.log('\nThese games still lean on another game.'); process.exit(1); } if (check) console.log('No game leans on another.');
