// Opens the full build with everything unlocked, visits the city and one game, comes back, and fails on any error.  node tools/handoff/opens.cjs <game>
const fs = require('fs'), path = require('path'), { launch, openGame } = require('../../tests/e2e/lib.cjs'), g = require('./games.cjs').find((x) => x.id === process.argv[2]);
(async () => {
  const save = JSON.parse(Buffer.from(fs.readFileSync(path.join(__dirname, '../../play/saves/100-percent.txt'), 'utf8').trim().split('.')[1], 'base64url').toString()); save.settings.quality = 'low';
  const b = await launch(), s = await openGame(b, { storage: { 'deepmaw.odyssey': JSON.stringify(save) } }), p = s.page;
  const go = async (id) => { await p.evaluate((id) => window.__odyssey.travel(id), id); await p.waitForFunction((id) => window.__odyssey.current?.id === id, id, { timeout: 180000 }); await p.waitForTimeout(6000); if ((await p.evaluate(() => window.__odyssey.current.id)) !== id) throw new Error(id + ' did not stay open'); console.log('  open: ' + id); };
  await p.evaluate(() => { window.__odyssey.autoLoop = true; });
  await go('nexus3d'); if (g.realm !== 'nexus3d') { await go(g.realm); await go('nexus3d'); }
  if (s.errors.length) throw new Error(s.errors.slice(0, 5).join('\n')); console.log(g.name + ' opens in the full game.'); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
