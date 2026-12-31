// Did the work keep to this game's own files?
const { execFileSync } = require('child_process'), own = require('./own.json'), first = execFileSync('git', ['rev-list', '--max-parents=0', 'HEAD'], { encoding: 'utf8' }).trim().split('\n').pop();
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 27 }).split('\n').filter(Boolean);
const out = [...new Set([...git('diff', '--name-only', '--no-renames', first), ...git('ls-files', '--others', '--exclude-standard')])].filter((f) => f.startsWith('src/') && !own.some((m) => (/[/-]$/.test(m) ? f.startsWith(m) : f === m)));
if (out.length) { console.log('These are shared copies; changes to them will not go home:\n' + out.map((f) => '  ' + f).join('\n')); process.exit(1); }
console.log('Only this game\'s own files were changed.');
