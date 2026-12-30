// Easier to see and to hold: a key that's been moved works in the world, and shows in the prompt; larger small print; colours pulled apart.
const { assert } = require('../lib.cjs');
exports.name = '45-access';
exports.options = {};
exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const G=__odyssey,S=G.state,r=G.current,d=r&&r.debug;' + (js.includes('return') ? js : 'return ' + js)));
  const draw = (n) => R(`G.renderEvery=${n};return 1`);
  await R("G.renderEvery=1e6;const s=S.odyssey;S.settings.quality='low';Object.assign(s,{revealed:true,name:'Ada',lampsLit:3});Object.assign(s.flags,{arrived:true,metWren:true,metCass:true,metPainter:true});G.travel('nexus3d');return 1");
  for (let i = 0; i < 200 && !(await R("r.id==='nexus3d'&&d.pz&&!d.cine&&d.pz.diverModel&&d.pz.diverModel.ready")); i++) { await draw(1); await g.advance(0.1); await draw(1e6); await new Promise((q) => setTimeout(q, 50)); }
  await R('G.openSettings();return 1'); await g.page.click('[data-t="2"]'); await g.page.click('[data-c="redgreen"]'); await g.shot('45-settings');
  assert(await R("S.settings.textSize===2&&S.settings.colours==='redgreen'&&document.body.style.filter.includes('see-redgreen')"), 'the settings take');
  await g.page.click('#st-keys'); await g.page.click('[data-k="KeyW"]'); await g.page.keyboard.press('i'); assert(await R("S.settings.keys.KeyI==='KeyW'"), 'W is on I now'); await g.page.click('[data-k="KeyM"]'); await g.page.keyboard.press('Escape'); assert(await R("!!document.getElementById('ky-close')"), 'Esc lets go of the key, not the card'); await g.shot('45-keys');
  await g.page.click('#ky-close'); await g.page.click('#st-close'); await g.advance(0.2);
  const z = () => R('return [d.P.x,d.P.z]'); const a = await z(); await g.page.keyboard.down('i'); await g.advance(0.7); await g.page.keyboard.up('i'); await g.advance(0.2); const b = await z(); assert(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.8, 'and I walks you forward: ' + a + ' to ' + b);
  await draw(1); await g.advance(0.2); await g.shot('45-square'); await R("d.panel='menu';return 1"); await g.advance(0.2); await g.shot('45-menu');
  await R("S.settings.colours='full';S.settings.textSize=0;S.settings.keys={};return 1");
};
