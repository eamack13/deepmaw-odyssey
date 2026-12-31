// Makes each game its own project, holding that game and the plug that joins it to the hub, and nothing else.
//   node tools/handoff/make.cjs <out folder> [game,game]
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), GAMES = require('./games.cjs');
const R = path.join(__dirname, '../..'), OUT = path.resolve(process.argv[2]), only = process.argv[3]?.split(','), at = (...p) => path.join(R, ...p), J = path.posix;
const read = (f) => fs.readFileSync(at(f), 'utf8'), isF = (f) => fs.existsSync(at(f)) && fs.statSync(at(f)).isFile();
const files = (p) => (fs.statSync(at(p)).isDirectory() ? fs.readdirSync(at(p)).sort().flatMap((f) => files(J.join(p, f))) : [p]), list = (a) => a.map((x) => `- ${x}`).join('\n');
const mine = (g) => [...g.own, ...g.story.map((s) => `src/story/${s}.ts`)], owns = (g, f) => mine(g).some((m) => (m.endsWith('/') ? f.startsWith(m) : f === m));
const rx = (glob) => new RegExp('^' + glob.replace(/[.+]/g, '\\$&').replace(/\*/g, '[^/]*') + '$');
/** every file that `f` brings in: code, types, textures, models */
const cache = {}, needs = (f) => (cache[f] ??= !/\.(ts|js|cjs)$/.test(f) ? [] : (() => {
  const t = read(f), dir = J.dirname(f), rel = (m) => J.normalize(J.join(dir, m.replace(/\?.*$/, ''))), out = [];
  for (const m of t.matchAll(/(?:from|import|require)\s*\(?\s*['"](\.[^'"]+)['"]/g)) { const p = rel(m[1]), q = [p, p + '.ts', p + '.js', p + '.cjs', p + '/index.ts'].find(isF); if (q) out.push(q); }
  for (const m of t.matchAll(/import\.meta\.glob\(\s*(\[[^\]]*\]|'[^']*')/g)) for (const q of m[1].matchAll(/'([^']+)'/g)) { const p = rel(q[1]), base = p.slice(0, p.indexOf('*')).replace(/[^/]*$/, ''); out.push(...files(base).filter((x) => rx(p).test(x))); }
  if (t.includes('virtual:deep-legacy')) out.push(...files('src/realms/deep/legacy'), 'src/legacy.d.ts');
  return out;
})());
const closure = (from) => { const seen = new Set(), q = [...from]; while (q.length) { const f = q.pop(); if (seen.has(f)) continue; seen.add(f); q.push(...needs(f)); } return seen; };
const FACTORY = { hub: ['nexusPlazaRealm', 'realms/nexus/nexusPlaza'], deep: ['deepRealm', 'realms/deep/deepRealm'], skyward: ['skywardRealm', 'realms/skyward/skyward'], irontide: ['irontideRealm', 'realms/irontide/irontide'], grotto: ['grottoRealm', 'realms/grotto/grotto'], rush: ['rushRealm', 'realms/rush/rush'], armada: ['armadaRealm', 'realms/armada/armada'], smallworld: ['smallworldRealm', 'realms/smallworld/smallworld'], undertow: ['undertowRealm', 'realms/undertow/undertow'], refraction: ['refractionRealm', 'realms/refraction/refraction'] };
const WORLDS = ['deep', 'reveal', 'nexus3d', 'skyward', 'irontide', 'grotto', 'armada', 'smallworld', 'rush', 'undertow', 'refraction'];
const VOICE = `> A person can change without becoming unworthy of recognition.

That is what the whole game is about, and it is **never said out loud**. It shows in small things: a beak nobody mentions, a form filled in before you arrived, somebody who knows your face. The voice is short plain sentences, dry and kind; jokes come from people being serious; no lectures.`;

const FILE = { hub: 'TheNexus', deep: 'TheDeep', skyward: 'Skyward', irontide: 'IronTide', grotto: 'TheStillGrotto', rush: 'TheRush', armada: 'TheGreyArmada', smallworld: 'TheSmallWorld', undertow: 'TheUndertow', refraction: 'TheRefraction' };
const claude = (g, borrowed, held) => `# ${g.name}

This project is **one game and nothing else**. It belongs to a larger game, Deepmaw: Odyssey, that is looked after somewhere else. Do not think about the rest of it, do not look for it, do not spend anything on it.

Read \`GAME.md\` first: what this game is, what would make it better, what must never change. Then the papers in \`docs/\`, and \`docs/larger-story.md\` once: the story and characters every game shares, and how the games join.

## Working on it
- \`npm install\`, then \`npm run dev\`. The first screen offers Play, A new game, and Everything unlocked.
- \`npm run build\` makes \`play/${FILE[g.id]}.html\`, the whole game in one file that opens with a double-click, and \`play/${FILE[g.id]}.zip\`, which the owner downloads from this branch. The browser tests use the first. Build and push the zip whenever there is something new worth playing, and tell the owner it's there.
- Before a push: \`npx tsc --noEmit\`. Before you call a piece of work done: also \`npx vitest run\`, \`npm run build\`, the browser tests for what you touched (\`node tests/e2e/run.cjs <name>\`), and \`node tools/check.cjs\`. Before you say the game is ready to go home: every test.
- The game's browser tests may never have been run on this project alone. Run them all once near the start, in the background, and fix any that expect something that isn't here.
- Every bug you fix gets a test. Look at screenshots (\`tests/e2e/out/\`) and judge them honestly.
- **Commit and push to this branch after every noticeable change**, as long as it type-checks. Never push to \`main\`, and never force a push.
- Keep going without stopping to ask; note decisions in \`GAME.md\`.

## Yours, and not yours
Change only this game's own files:
${list(mine(g).filter((m) => m.endsWith('/') ? true : held.has(m)).map((m) => `\`${m}\``))}
- new files inside those, or in \`src/assets/${g.id}/\`, \`tests/unit/${g.id}-*.test.ts\`, \`tests/e2e/scenarios/${g.id}-*.cjs\`

**The \`own/\` folder** holds models and scene code that began in another game. They are this game's now: nothing else uses these copies, so change them, rewrite them or throw them away. **This game should look, move and sound like nothing but itself.** Where something in \`own/\` or in the shared art makes it feel like another game, replacing it is good work.

Everything else in \`src/\` is **the plug**: what joins this game to the hub (starting up, saves, light, pearls, choices, dialogue, coming and going) and basic drawing. Don't edit it here; those changes don't go home. If the game needs one of those pieces to work differently, copy it into \`own/\` and use your copy. Only if the plug itself is wrong, write it under "Asks" in \`GAME.md\`. \`node tools/check.cjs\` tells you if you touched it.
${g.lends.length ? `\nThe larger game also uses these files of yours, so everything they export must keep its name and meaning:\n${list(g.lends.map((f) => `\`${f}\``))}\n` : ''}
## Rules
1. **Original.** Nothing copied from another game, or from a real army, navy or company: no models, maps, names, music, characters or insignia. New assets are CC0 only, with the licence checked on the live page, put in \`src/assets/${g.id}/\` and listed in \`GAME.md\` with name, link and licence.
2. **60 frames a second on an ordinary laptop** with built-in graphics. Costly effects sit behind the quality setting.
3. **Trackpad and keyboard are enough.** The settings (large print, colours, calm motion, movable keys, quality) keep working.
4. No flashing, no gore, no sexual content, no grinding needed to get on.
5. **Old saves always open.** Its save is \`${g.save}\` in \`src/state/gamestate.ts\`. Never rename or remove what is in it; new things go in this game's own state with a starting value.
6. The game's own name for its world, and how it is entered and left, stay: it leaves by \`game.travel('nexus3d', …)\`.

## When something is finished
Two levels, and both are automatic:
1. **Every noticeable change** is pushed to this branch. Nothing else happens; half-done work is fine here.
2. **When a piece of work is finished and good to play**, say in plain words under "What changed" in \`GAME.md\` what is new, run the checks above and \`npm run build\`, and push **with the new \`play/${FILE[g.id]}.zip\`**. That zip is the signal: GitHub then copies this game's own files into the full game, checks it, opens it, rebuilds the owner's one big file and pushes it. It takes several minutes.

So never push the zip with something broken or half done in it. After pushing one, look once, later, whether it worked: \`gh api 'repos/eamack13/deepmaw-odyssey/actions/runs?branch=game/${g.id}&per_page=1' --jq '.workflow_runs[0] | .status, .conclusion'\`. If it failed, the full game has simply kept its last working version: \`gh api repos/eamack13/deepmaw-odyssey/commits/<sha>/check-runs\` says what went wrong; fix it here and push a new zip. A clash with \`main\` is for the main chat: tell the owner. Leave \`.github/\` and \`tools/\` as they are.
`;
const brief = (g, scen) => `# ${g.name}

${g.what}

**How it plays:** ${g.loop}

**What it should feel like:** ${g.feel}

${VOICE}

## What is in it today
${list(g.has)}

## What would make it better
Start by playing it from its first minute to its last, and list everything rough. Then:
${list([...(scen.length ? [] : ['A browser test that plays it from start to finish: only one that opens it came along (`tests/e2e/scenarios/00-alone.cjs`)']), ...g.next])}

## Never change
${list(g.never)}

## How it plugs into the larger game
- **Entered** from a city called the Nexus and left the same way. Here a plain screen stands in for it.
- **Light**, which lights the lamps of a lighthouse there: ${g.light}. How much this game earns must not change without an entry under Asks.
- **Pearls** are one purse shared by every game.
- **Choices** move traits and friendships that the Painter's Portrait and later scenes read. The whole story, its people and how the games join: \`docs/larger-story.md\`.

---
## What changed

## Decisions

## Asks (changes wanted in shared pieces)

## Assets added
`;
const CHECK = `// Did the work keep to this game's own files?
const { execFileSync } = require('child_process'), own = require('./own.json'), first = execFileSync('git', ['log', '-1', '--format=%H', '--', 'tools/from.json'], { encoding: 'utf8' }).trim();
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 27 }).split('\\n').filter(Boolean);
const out = [...new Set([...git('diff', '--name-only', '--no-renames', first), ...git('ls-files', '--others', '--exclude-standard')])].filter((f) => f.startsWith('src/') && !own.some((m) => (/[/-]$/.test(m) ? f.startsWith(m) : f === m)));
if (out.length) { console.log('These are shared copies; changes to them will not go home:\\n' + out.map((f) => '  ' + f).join('\\n')); process.exit(1); }
console.log('Only this game\\'s own files were changed.');
`;
const ZIP = (g) => `// Packs the built game: unzip, double-click, play. Everything is inside the one file.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), N = '${FILE[g.id]}', R = path.join(__dirname, '../play'), t = fs.mkdtempSync(path.join(os.tmpdir(), 'pack-')), out = path.join(R, N + '.zip');
fs.mkdirSync(path.join(t, N)); fs.copyFileSync(path.join(R, N + '.html'), path.join(t, N, N + '.html'));
fs.writeFileSync(path.join(t, N, 'How to play.txt'), ${JSON.stringify(g.name + '\n\nDouble-click the .html file. It opens in your browser and plays by itself: no install and no internet needed.\nIt saves in that browser, apart from every other game.\nIf it feels slow, press Esc and set Quality to low.\n')});
fs.rmSync(out, { force: true }); execFileSync('zip', ['-q', '-X', '-r', '-9', out, N], { cwd: t }); fs.rmSync(t, { recursive: true }); console.log('play/' + N + '.zip ' + (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');
`;
const everything = files('src').filter((f) => /\.(ts|js)$/.test(f)), base = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: R, encoding: 'utf8' }).trim();
for (const g of GAMES) {
  if (only && !only.includes(g.id)) continue;
  const dir = path.join(OUT, g.id), write = (f, s) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s); }, copy = (f, to = f) => { fs.mkdirSync(path.dirname(path.join(dir, to)), { recursive: true }); fs.copyFileSync(at(f), path.join(dir, to)); };
  fs.rmSync(dir, { recursive: true, force: true });
  g.lends = everything.filter((f) => owns(g, f) && everything.some((q) => !owns(g, q) && q !== 'src/main.ts' && needs(q).includes(f)));
  const [fac, file] = FACTORY[g.id], roots = [`src/${file}.ts`, 'src/engine/game.ts', 'src/engine/access.ts', 'src/engine/gl.ts', 'src/fonts.ts', ...(g.id === 'hub' ? ['src/realms/reveal/revealRealm.ts'] : []), ...mine(g).filter((m) => m.startsWith('src/')).flatMap(files)];
  // its unit tests come along; one that reaches into another game stays behind
  const core = closure(roots), tests = mine(g).filter((m) => m.startsWith('tests/unit/')), ok = tests.filter((t) => !/readFileSync|readdirSync/.test(read(t)) && [...closure([t])].every((f) => core.has(f) || f === t || !f.startsWith('src/realms/')));
  const held = closure([...roots, ...ok]), alien = WORLDS.filter((w) => w !== g.realm && w !== 'reveal' && w !== 'nexus3d');
  const scen = mine(g).filter((m) => m.startsWith('tests/e2e/')).filter((f) => { const t = [...closure([f])].filter((q) => q.startsWith('tests/')).map(read).join('\n'); return g.id === 'hub' ? !/travel\('(?!nexus)/.test(t) && !/new RegExp|play\/saves/.test(t) : !new RegExp(`travel\\('(?:reveal|${alien.join('|')})'|play/saves`).test(t) && !/\bpz\b|\.plaza\b|debug\.P\.|__closedText|drain_first|"studio"/.test(read(f)); }); // (a test that needs the city itself stays with the whole game)
  for (const f of [...held, ...closure(scen), 'tests/e2e/lib.cjs', 'tests/e2e/run.cjs', 'vite.config.ts', 'tsconfig.json', 'index.html', 'package-lock.json']) copy(f);
  if (g.id !== 'hub') for (const f of scen) { // a test that goes on into the city, or starts there, keeps only the part that is this game
    const s = read(f).replace(/  assert\(await R\([^\n]*well_first[^\n]*\n  await runDialogue\(g\);\n/, '').replace(/  assert\(await R\([^\n]*irongate_open[^\n]*\n(?=  for \(let i = 0; i < 40)/, '').replace(/assert\((await runDialogue\(g\)), 'the stair narration plays'\)/, '$1').replace(/((?:returns you to the 3D city|back in the Nexus|back through the Gate to the 3D city)'\);\n)[\s\S]*$/, '$1};\n'); if (s !== read(f)) write(f, s);
  }
  copy('.github/workflows/home.yml'); copy('play/saves/100-percent.txt', 'src/standalone/full-save.txt'); copy('tools/handoff/alone/door.ts', 'src/standalone/door.ts');
  write('src/standalone/where.ts', `// Imported before anything else: this game alone, with a save of its own.\nexport const ALONE = { id: '${g.id}', name: ${JSON.stringify(g.name.replace(/ \(.*/, ''))}, lamps: ${g.lamps} };\nif (!navigator.webdriver) (globalThis as { __alone?: string }).__alone = '.' + ALONE.id;\n`);
  const grotto = g.id === 'grotto', start = g.id === 'hub' ? 'deep' : 'nexus3d', real = [g.realm, ...(g.id === 'hub' ? ['reveal'] : [])];
  write('src/main.ts', `// ${g.name}, on its own. The rest of the world is a door (standalone/door.ts).
import { ALONE } from './standalone/where';
import './fonts';
import { Game } from './engine/game';
import type { RealmId } from './engine/realm';
import { installAccess, installKeys } from './engine/access';
import { ${fac} } from './${file}';
${g.id === 'hub' ? "import { revealRealm } from './realms/reveal/revealRealm';\n" : ''}${grotto ? "import { checkAchievements, offlineEarnings, earn, tick, weather } from './systems/grotto';\n" : ''}import { doorRealm, newGame } from './standalone/door';

installKeys();
const game = new Game(document.getElementById('c') as HTMLCanvasElement);
installAccess(game.deep.ctx, () => game.state.settings);
document.title = ALONE.name;
if (!navigator.webdriver && !game.state.odyssey.name && !game.state.deep.stats.runs) (game as unknown as { replaceState(s: unknown): void }).replaceState(newGame());
game.register(${fac});
${g.id === 'hub' ? 'game.register(revealRealm);\n' : ''}for (const id of ${JSON.stringify(WORLDS.filter((w) => !real.includes(w)))} as RealmId[]) game.register(doorRealm(id, '${g.realm}'));
game.on('reveal', () => game.travel('reveal'));
game.on('toNexus', () => game.travel('nexus3d'));
${grotto ? `// the cave goes on glowing on every screen, and while the page is closed
let t = 0;
game.on('frame', (dt: number) => { const G = game.state.grotto; weather.t += dt; if (!G.arrived) return; tick(G, dt); G.lastTick = Date.now(); if ((t += dt) > 0.5) { t = 0; for (const a of checkAchievements(G)) game.deep.ui.showToast('Achievement: ' + a.name, '#fff1c8'); } });
const G = game.state.grotto, away = Date.now() - (G.lastTick || Date.now()), off = G.arrived && away > 60_000 ? offlineEarnings(G, away) : null;
if (off) { earn(G, off.glow); G.lastTick = Date.now(); game.start('grotto', { slept: { secs: off.secs, glow: off.glow, capped: off.capped, dream: null } }); }
else ` : ''}game.start(navigator.webdriver ? (game.state.odyssey.revealed ? 'nexus3d' : 'deep') : '${start}');

// test hook (harmless in normal play)
(window as unknown as { __odyssey: Game }).__odyssey = game;
`);
  write('tests/e2e/scenarios/00-alone.cjs', `// The game opens on its own, new and with everything unlocked, and nothing complains.
const { assert } = require('../lib.cjs');
exports.run = async (g) => {
  await g.eval(() => { const G = window.__odyssey, s = G.state; s.odyssey.revealed = ${g.id !== 'deep'}; s.odyssey.name = 'Diver'; s.odyssey.lampsLit = ${g.lamps}; s.settings.quality = 'low'; });
  for (const k of [0, 1]) {
    await g.eval((k) => { const G = window.__odyssey; G.travel('${start}'); if (k) { const B = G.current; } G.travel('${g.realm}'); }, k); await g.advance(3); await g.page.waitForTimeout(1500); await g.advance(1);
    assert(await g.realm() === '${g.realm}', 'it opens'); await g.shot('alone-' + (k ? 'again' : 'new'));
  }
  await g.eval(() => window.__odyssey.travel('${start}')); await g.advance(0.5); await g.shot('alone-door');
};
`);
  const pk = JSON.parse(read('package.json')); pk.name = 'deepmaw-' + g.id; pk.scripts = { dev: 'vite', build: 'tsc --noEmit && vite build --mode single && node tools/zip.cjs', typecheck: 'tsc --noEmit', test: 'vitest run', e2e: 'node tests/e2e/run.cjs', check: 'node tools/check.cjs' }; write('package.json', JSON.stringify(pk, null, 2) + '\n');
  write('.gitignore', 'node_modules/\ndist/\nplay/*.html\ntests/e2e/out/\n*.log\n.DS_Store\n'); write('tools/check.cjs', CHECK); write('tools/zip.cjs', ZIP(g)); for (const f of ['vite.config.ts', 'tests/e2e/lib.cjs', 'tests/e2e/run.cjs']) write(f, read(f).replaceAll('DeepmawOdyssey.html', FILE[g.id] + '.html')); write('tools/own.json', JSON.stringify([...mine(g), 'src/main.ts', 'src/standalone/', `src/assets/${g.id}/`], null, 1) + '\n'); write('tools/from.json', JSON.stringify({ game: g.id, base }) + '\n');
  write('CLAUDE.md', claude(g, null, new Set([...held, ...scen]))); write('GAME.md', brief(g, scen)); write('README.md', `# ${g.name}\n\n${g.what}\n\nStart with \`GAME.md\`.\n`);
  for (const d of [...g.docs, 'art-direction.md']) copy('docs/' + d, 'docs/' + path.basename(d));
  write('docs/larger-story.md', read('tools/handoff/alone/larger-story.md') + read('docs/story.md').replace('# Story bible', '# The story notes'));
  fs.readdirSync(at('docs/shots')).filter((f) => g.shots.some((s) => f.startsWith(s + '-'))).slice(0, 8).forEach((f) => copy('docs/shots/' + f, 'docs/pictures/' + f));
  const size = execFileSync('du', ['-sm', dir], { encoding: 'utf8' }).split('\t')[0], foreign = [...held].filter((f) => f.startsWith('src/realms/') && !owns(g, f) && !f.startsWith('src/realms/deep/'));
  console.log(`${g.id}: ${held.size} files, ${size} MB, unit ${ok.length}/${tests.length}, browser ${scen.length}/${mine(g).filter((m) => m.startsWith('tests/e2e/')).length}, borrowed scene files ${foreign.length}`);
}
