// Did a game's branch keep to its own files?  node tools/handoff/check.cjs <game> [base, default origin/main]
const { execFileSync } = require('child_process'), GAMES = require('./games.cjs');
const id = process.argv[2], base = process.argv[3] || 'origin/main', g = GAMES.find((x) => x.id === id);
if (!g) { console.error('Which game? ' + GAMES.map((x) => x.id).join(', ')); process.exit(2); }
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 27 }).split('\n').filter(Boolean);
const from = git('merge-base', base, 'HEAD')[0], changed = [...new Set([...git('diff', '--name-only', '--no-renames', from), ...git('ls-files', '--others', '--exclude-standard')])];
const mine = [...g.own, ...g.story.map((s) => `src/story/${s}.ts`), ...g.docs.map((d) => `docs/${d}`), `src/assets/${id}/`, `docs/handoff/${id}.md`, `docs/shots/${id}-`, `tests/unit/${id}-`, `tests/e2e/scenarios/${id}-`];
const out = changed.filter((f) => !mine.some((m) => (/[/-]$/.test(m) ? f.startsWith(m) : f === m)));
console.log(`${g.name}: ${changed.length} files changed, ${out.length} outside its own.`);
if (out.length) { console.log(out.map((f) => '  ' + f).join('\n')); console.log(`Undo these, and write what you need in docs/handoff/${id}.md instead.`); process.exit(1); }
