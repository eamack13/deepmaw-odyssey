// The delivery test: unzip play/DeepmawOdyssey.zip into a fresh folder and open the HTML exactly as a double-click
// does (a file:// URL, no server). Fails on any console error, any request that isn't a data: URL or the page
// itself, or any texture/model that didn't load. Usage: node tests/e2e/zip-check.cjs
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

(async () => {
  const zip = path.resolve(__dirname, '../../play/DeepmawOdyssey.zip');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dmo-unzip-'));
  execFileSync('unzip', ['-q', zip, '-d', dir]);
  const html = path.join(dir, 'DeepmawOdyssey', 'DeepmawOdyssey.html');
  if (!fs.existsSync(html)) throw new Error('the zip does not contain DeepmawOdyssey/DeepmawOdyssey.html');
  const url = 'file://' + html;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const problems = [], requests = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) problems.push(`console ${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
  page.on('request', (r) => requests.push(r.url()));
  page.on('requestfailed', (r) => problems.push('request failed: ' + r.url().slice(0, 120)));
  // a returning player, so it boots straight into the 3D Nexus with every third-party asset in view
  const now = Date.now();
  await page.addInitScript((save) => { if (!localStorage.getItem('deepmaw.odyssey')) localStorage.setItem('deepmaw.odyssey', save); },
    JSON.stringify({ v: 3, created: now, lastPlayed: now, odyssey: { revealed: true, revealedAt: now, name: 'Ada', session: 1, chapter: 1, lampsLit: 0, flags: { arrived: true, metWren: true, metCassius: true }, quests: {}, nexusX: 0, lastRealm: 'nexus3d' } }));
  await page.goto(url, { timeout: 90000 }); // 12 MB and a 3D city: slow when the machine is busy
  await page.waitForFunction(() => window.__odyssey && window.__odyssey.current && window.__odyssey.current.id === 'nexus3d', null, { timeout: 60000 });
  // let the asynchronous model loads finish and the scene settle: once loaded, the Nexus merges its static meshes, so the
  // castle kit is measured in triangles (merging keeps those) and the mesh count must hold still for 3 s
  const report = await page.waitForFunction(() => {
    const pz = window.__odyssey.current.debug.plaza; if (!pz) return null;
    const maps = new Set(), meshes = [];
    pz.scene.traverse((o) => { if (o.isMesh) { meshes.push(o); const m = o.material; for (const k of ['map', 'normalMap', 'roughnessMap']) if (m && m[k] && m[k].image && m[k].image.src) maps.add(m[k]); } });
    const imgs = [...maps].map((t) => ({ src: t.image.src.slice(0, 22), ok: t.image.complete && t.image.naturalWidth > 0 }));
    const kit = meshes.filter((o) => o.material && o.material.map && o.material.map.image && o.material.map.image.naturalWidth === 512 && o.material.map.magFilter === 1003);
    const kitTriangles = Math.round(kit.reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1), 0));
    const w = window.__zc || (window.__zc = { n: -1, since: 0, last: null }); if (w.n !== meshes.length) { w.n = meshes.length; w.since = performance.now(); }
    w.last = { images: imgs.length, notLoaded: imgs.filter((i) => !i.ok).length, notData: imgs.filter((i) => !i.src.startsWith('data:')).length, meshes: meshes.length, kitTriangles };
    if (w.last.notLoaded || kitTriangles < 15000 || performance.now() - w.since < 3000) return null;
    return w.last;
  }, null, { timeout: 90000, polling: 500 }).then((h) => h.jsonValue()).catch(() => null);
  const seen = await page.evaluate(() => window.__zc && window.__zc.last); // on a failure, what was there
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.resolve(__dirname, 'out', 'zip-double-click.png') });
  const outside = requests.filter((u) => u !== url && !u.startsWith('data:') && !u.startsWith('blob:'));
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
  const ok = report && report.notData === 0 && outside.length === 0 && problems.length === 0;
  console.log(JSON.stringify({ zipMB: +(fs.statSync(zip).size / 1048576).toFixed(2), report, seen, outside, problems }, null, 1));
  console.log(ok ? '  ✓ zip double-click check' : '  ✗ zip double-click check');
  process.exit(ok ? 0 : 1);
})();
