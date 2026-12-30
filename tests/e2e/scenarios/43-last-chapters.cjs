// The evenings, the last sitting, the Dark Hour, and the way home: each is offered by somebody, happens, and gives you the world back.
const { assert } = require('../lib.cjs');
exports.name = '43-last-chapters';
exports.options = {};
exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const G=__odyssey,S=G.state,r=G.current,d=r&&r.debug;' + (js.includes('return') ? js : 'return ' + js)));
  const draw = (n) => R(`G.renderEvery=${n};return 1`);
  const until = async (js, n = 200) => { for (let i = 0; i < n; i++) { if (await R(js)) return; await draw(1); await g.advance(0.1); await draw(1e6); await new Promise((q) => setTimeout(q, 50)); } throw new Error('never: ' + js); };
  // read a scene to its end, taking the given choice
  const read = async (pick = 0) => { await R(`const q=d.dlg;let n=0;while(q&&!q.done&&n++<99){if(q.choosing)q.choose(${pick});else{q.tick(99);q.advance();}}return 1`); for (let i = 0; i < 8 && (await R('!!d.dlg&&d.dlg.done')); i++) { await draw(1); await g.page.keyboard.press('Space'); await g.advance(0.05); } await draw(1e6); };
  const scene = (id) => until(`!!d.dlg&&d.dlg.scene.id==='${id}'`);
  await R("G.renderEvery=1e6;const s=S.odyssey;S.settings.quality='low';Object.assign(s,{revealed:true,name:'Ada',lampsLit:11});Object.assign(s.flags,{arrived:true,metWren:true,metCass:true,metCassius:true,metPainter:true,painterAsked:true,metMara:true,ledgerSigned:true});S.rel.cassius.met=S.rel.wren.met=true;S.rel.wren.aff=S.rel.cassius.aff=30;G.travel('nexus3d');return 1");
  await until("r.id==='nexus3d'&&d.pz&&!d.cine&&d.pz.diverModel&&d.pz.diverModel.ready"); await g.advance(0.5);

  // the Dark Hour: Wren asks, the light goes out, the sea goes home, and it all comes back
  await R("d.interact('wren');return 1"); await scene('ask_dark'); await read(); await scene('dark_steps'); await R("const q=d.dlg;let n=0;while(q.scene.id!=='dark_out'&&n++<40){q.tick(99);q.advance();}return 1");
  await draw(1); await g.advance(0.4); await R('d.pz.dark.k=1;d.pz.dark.sea=1;d.pz.dark.since=12;return 1'); await g.advance(0.3); assert(await R('d.pz.street.group.visible'), 'there is a street down there'); await g.shot('43-street');
  await read(); await scene('dark_door'); await draw(1); await g.advance(0.3); await g.shot('43-door'); await read(0); await scene('dark_back'); await read(); await until('!d.dlg&&!d.eve.on&&!d.eve.busy');
  assert(await R('S.odyssey.flags.darkKept&&!d.pz.street.group.visible&&d.pz.dark.k===0'), 'the light and the sea are back where they were'); await until("d.pz.spots.some(q=>q.id==='mara')", 20);

  // the last sitting: you won't hold still
  await R("S.odyssey.lampsLit=12;d.interact('studio');return 1"); await scene('sit_call'); await read(); assert(await R('!!d.sitting'), 'you sit'); await draw(1); await g.advance(0.3);
  for (let i = 0; i < 90 && (await R('!!d.sitting&&!d.sitting.over')); i++) { await g.page.mouse.move(640 + Math.sin(i * 0.9) * 130, 330 + Math.sin(i * 1.31) * 190, { steps: 3 }); await g.advance(0.4); } await until('!!d.dlg', 30); assert((await R('d.dlg.scene.id')) === 'sit_thumb', 'your thumb is in it'); await read(); assert(await R('S.odyssey.flags.painterFriend&&!S.odyssey.flags.painterDone'), 'and nobody is finished');

  // an evening with each of them
  for (const who of ['wren', 'cassius']) { await R(`S.odyssey.flags.eve_time=-9999;S.odyssey.flags.eve_lamp=0;d.interact('${who}');return 1`); await scene('ask_' + who); await read(); await until('!!d.eve.on&&!!d.dlg&&d.dlg.scene.id.startsWith("ev_")'); await draw(1); await g.advance(0.3); await g.shot('43-evening-' + who); await read(); await until('!d.dlg&&!d.eve.on&&!d.eve.busy'); }

  // the way home: Pip asks, you fly it beside them with nothing pressed, and there's a nest
  await R("G.renderEvery=1e6;S.loops=1;Object.assign(S.odyssey.flags,{skyArrived:true,wayHome:true,pipFirstFlight:true,pipNests:true,flyTutorial:true});S.sky.goal=[true,true,true,false,false,false];S.sky.morphSeen=9;S.sky.runs=9;G.travel('skyward');return 1"); await until("r.id==='skyward'&&d.mode==='nest'"); await g.advance(2); assert((await R("d.sceneFor('pip')")) === 'island_ask', 'Pip has something to ask');
  await read(); await R("d.startScene('island_ask');return 1"); await read(); assert((await R('d.mode')) === 'island', 'off you go'); await g.advance(8); const x0 = await R('d.island.p.x'); assert(x0 > 40, 'and it flies by itself: ' + x0);
  await R('d.island.p.x=1500;d.island.p.hx=1525;return 1'); await g.advance(12); await until('!!d.dlg', 60); await draw(1); await g.advance(0.5); await g.advance(0.5); await g.shot('43-island'); await read(); await until("d.mode==='nest'", 60); assert(await R('S.odyssey.flags.islandDone'), 'they have been home');
};
