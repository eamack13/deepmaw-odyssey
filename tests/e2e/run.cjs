// Automated playthroughs. Usage: node tests/e2e/run.cjs [scenario-name-filter]
// Every scenario runs against play/DeepmawOdyssey.html. Any console error fails the run.
const fs = require('fs');
const path = require('path');
const { launch, openGame } = require('./lib.cjs');

(async () => {
  const filter = process.argv[2] || '';
  const dir = path.join(__dirname, 'scenarios');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.cjs') && new RegExp(filter).test(f)).sort();
  const browser = await launch();
  let failed = 0;
  const t0 = Date.now();
  for (const f of files) {
    const scen = require(path.join(dir, f));
    const label = f.replace('.cjs', '');
    const s0 = Date.now();
    let game = null;
    try {
      game = await openGame(browser, scen.options || {});
      await scen.run(game, { browser, openGame });
      game.checkErrors(label);
      const gameErrors = await game.eval(() => window.__odyssey.errors);
      if (gameErrors.length) throw new Error('game loop errors:\n' + gameErrors.join('\n'));
      console.log(`  ✓ ${label}  (${((Date.now() - s0) / 1000).toFixed(1)}s)`);
    } catch (e) {
      failed++;
      console.log(`  ✗ ${label}\n    ${String(e.message || e).split('\n').join('\n    ')}`);
      if (game) { try { await game.shot('FAIL-' + label); } catch { /* ignore */ } }
    } finally {
      if (game) await game.close();
    }
  }
  await browser.close();
  console.log(`\n${files.length - failed}/${files.length} scenarios passed in ${((Date.now() - t0) / 1000).toFixed(1)}s. Screenshots: tests/e2e/out/`);
  process.exit(failed ? 1 : 0);
})();
