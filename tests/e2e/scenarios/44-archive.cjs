// The Archive: browse it with the keys, ask it for pages by the right word, and go through the door that's there at fourteen minutes past.
const { assert } = require('../lib.cjs');
exports.name = '44-archive';
exports.options = {};
exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const G=__odyssey,S=G.state,r=G.current,d=r&&r.debug;' + (js.includes('return') ? js : 'return ' + js)));
  const draw = (n) => R(`G.renderEvery=${n};return 1`);
  const until = async (js, n = 200) => { for (let i = 0; i < n; i++) { if (await R(js)) return; await draw(1); await g.advance(0.1); await draw(1e6); await new Promise((q) => setTimeout(q, 50)); } throw new Error('never: ' + js); };
  await R("G.renderEvery=1e6;const s=S.odyssey;S.settings.quality='low';Object.assign(s,{revealed:true,name:'Ada',lampsLit:3});Object.assign(s.flags,{arrived:true,metWren:true,metCass:true,metPainter:true});S.lore.found=['SKY-6','TAB-I-1','MYTH-1','MYTH-2','CAL-1','CAL-9','HER-1','SAINT-1','SAINT-2','BUR-1','BUR-2','BUR-3','STEEL-1','STEEL-2','STEEL-5','PET-4','WING-6','FLT-2','MOSS-3','GULL-1'];G.travel('nexus3d');return 1");
  await until("r.id==='nexus3d'&&d.pz&&!d.cine&&d.pz.diverModel&&d.pz.diverModel.ready"); await R("d.panel='archive';return 1"); await draw(1); await g.advance(0.2);
  const ask = async (w) => { const p = await R('const V=G.deep.V;return d.archiveBox.map((v)=>v*V.sc/V.dpr)'); await g.page.mouse.click(p[0], p[1]); await g.advance(0.1); if (!(await R('d.archiveAsking'))) throw new Error('the box did not take the click at ' + p + ' ' + (await R('return JSON.stringify([d.panel,innerWidth,innerHeight,window.V])'))); await g.page.keyboard.type(w); await g.advance(0.1); await g.page.keyboard.press('Enter'); await g.advance(0.2); };
  const has = (id) => R(`S.lore.found.includes('${id}')`);
  await ask('wasd'); assert(!(await has('DRAWER-1')), 'the wrong word brings nothing'); await ask('heron'); assert(!(await has('DRAWER-2')), 'and you can’t skip a page'); await ask('look down'); assert(await has('DRAWER-1'), 'the menu’s word opens the wrong drawer'); await ask('heron'); assert(await has('DRAWER-2'), 'the heron'); await g.shot('44-drawer'); await ask('somebody'); assert(await has('DRAWER-3'), 'and what it knew');
  await g.page.keyboard.press('ArrowRight'); await g.advance(0.1); await g.shot('44-shelves');
  await R('d.panel=null;d.startWait();return 1'); await until("!!d.dlg&&d.dlg.scene.id==='wait_room'"); await draw(1); await g.advance(0.3); await g.shot('44-room');
  await R('const q=d.dlg;let n=0;while(!q.done&&n++<60){if(q.choosing)q.choose(1);else{q.tick(99);q.advance();}}return 1'); for (let i = 0; i < 8 && (await R('!!d.dlg')); i++) { await g.page.keyboard.press('Space'); await g.advance(0.1); } await until('!d.eve.on&&!d.eve.busy', 60); assert(await has('ROOM-1'), 'you’re down as present'); assert(!(await R('d.pz.waiting.group.visible')), 'and it isn’t there any more');
};
