// Shared helpers for the automated playthroughs. Runs the real single-file build in Chromium.
const path = require('path');
const fs = require('fs');
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'out');
const BUILD = 'file://' + (process.env.DMO_BUILD || path.join(ROOT, 'play/TheStillGrotto.html'));

class Fail extends Error {}
function assert(cond, msg) { if (!cond) throw new Fail(msg); }

async function launch() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await playwright.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  return browser;
}

/**
 * Open the game in a fresh context.
 * opts.storage: localStorage entries to seed before the game boots.
 */
async function openGame(browser, opts = {}) {
  const context = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  // Macs and many other machines let a shader read sixteen textures; this one allows thirty-two, so the limit is kept by hand
  await page.addInitScript(() => {
    const P = WebGL2RenderingContext.prototype, use = P.useProgram, seen = new WeakSet(), T = new Set([0x8b5e, 0x8b5f, 0x8b60, 0x8b62, 0x8dc1, 0x8dc4, 0x8dc5, 0x8dca, 0x8dcf, 0x8dd2]); window.__samplers = 0;
    P.useProgram = function (p) { if (p && !seen.has(p)) { seen.add(p); let n = 0; const L = []; for (let i = this.getProgramParameter(p, 0x8b86) - 1; i >= 0; i--) { const u = this.getActiveUniform(p, i); if (u && T.has(u.type)) { n += u.size; L.push(u.name); } } window.__samplers = Math.max(window.__samplers, n); if (n > 16) console.error(`a shader reads ${n} textures, a Mac allows 16: ${L.join(' ')}`); } return use.call(this, p); };
  });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message)));
  if (opts.storage) {
    await page.addInitScript((entries) => {
      // seed once per test context (a marker in localStorage itself: sessionStorage proved unreliable across reloads)
      if (localStorage.getItem('__e2e_seeded')) return;
      localStorage.clear();
      for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
      localStorage.setItem('__e2e_seeded', '1');
    }, opts.storage);
  }
  await page.goto(BUILD);
  await page.waitForFunction(() => window.__odyssey && window.__odyssey.current);
  // drive frames ourselves so playthroughs are fast and repeatable
  await page.evaluate(() => { window.__odyssey.autoLoop = false; });
  const api = {
    page, context, errors,
    /** advance the game by `seconds` of game time at 60 fps. Every step is simulated; on waits of half a second or more only
     *  one frame in ten is drawn (the software renderer is slow, and input is held until a drawn frame reads it) */
    async advance(seconds, perFrame) {
      await page.evaluate(({ n, perFrame }) => {
        const g = window.__odyssey;
        const fn = perFrame ? new Function('g', 'D', 'i', perFrame) : null;
        const every = g.renderEvery; if (every <= 1 && n >= 30) g.renderEvery = 10;
        for (let i = 0; i < n; i++) { if (fn) fn(g, g.deep, i); g.frame(1 / 60); }
        if (every <= 1) g.renderEvery = every;
      }, { n: Math.round(seconds * 60), perFrame: perFrame || null });
    },
    async eval(fn, arg) { return page.evaluate(fn, arg); },
    /** click at virtual-view coordinates (the engine's 1000x720-minimum layout space) */
    async clickV(vx, vy) {
      const p = await page.evaluate(({ vx, vy }) => { const V = window.__odyssey.deep.V; return { x: vx * V.sc / V.dpr, y: vy * V.sc / V.dpr }; }, { vx, vy });
      await page.mouse.click(p.x, p.y);
    },
    async shot(name) {
      await page.evaluate(() => { const g = window.__odyssey, n = g.renderEvery; g.renderEvery = 1; g.frame(1 / 60); g.renderEvery = n; });
      await page.screenshot({ path: path.join(OUT, name + '.png') });
    },
    async realm() { return page.evaluate(() => window.__odyssey.current.id); },
    async close() { await context.close(); },
    checkErrors(label) {
      const gameErrors = [];
      assert(errors.length === 0, `${label}: console errors:\n  ` + errors.join('\n  '));
      return gameErrors;
    },
  };
  return api;
}

module.exports = { launch, openGame, assert, Fail, OUT, ROOT };

/** Play through the current Nexus dialogue: clicks to advance, picks `choices[i]` (or 0) at each choice. */
async function runDialogue(g, choices = [], maxSteps = 200) {
  const every = await g.eval(() => { const G = window.__odyssey, e = G.renderEvery; if (e <= 1) G.renderEvery = 3; return e; }); // one drawn frame per 3-frame step
  const done = (v) => g.eval((e) => { window.__odyssey.renderEvery = e; }, every).then(() => v);
  let ci = 0;
  for (let i = 0; i < maxSteps; i++) {
    const st = await g.eval(() => { const r = window.__odyssey.current; const d = r.debug && r.debug.dlg; return d ? { on: true, choosing: d.choosing } : { on: false }; });
    if (!st.on) return done(true);
    if (st.choosing) { const k = (choices[ci++] ?? 0) + 1; await g.page.keyboard.press('Digit' + k); }
    else await g.page.keyboard.press('Space');
    await g.advance(0.05);
    await g.page.keyboard.press('Space'); // first press completes the typewriter, second advances
    await g.advance(0.05);
  }
  return done(false);
}
module.exports.runDialogue = runDialogue;
