// The loops that aren't the table: a flame carried round the town, five places to sit, somewhere before Cass; the paper; and the end that isn't one.
const { assert } = require('../lib.cjs');
exports.name = '42-three-other-loops';
exports.options = {};
exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const G=__odyssey,S=G.state,r=G.current,d=r&&r.debug;' + (js.includes('return') ? js : 'return ' + js)));
  const draw = (n) => R(`G.renderEvery=${n};return 1`);
  const until = async (js, n = 400) => { for (let i = 0; i < n; i++) { if (await R(js)) return; await draw(1); await g.advance(0.1); await draw(1e6); await new Promise((q) => setTimeout(q, 60)); } throw new Error('never: ' + js); };
  const talk = async () => { for (let k = 0; k < 90 && (await R('!!d.dlg')); k++) { await draw(10); await g.page.keyboard.press((await R('d.dlg&&d.dlg.choosing')) ? 'Digit1' : 'Space'); await g.advance(0.35); } await draw(1e6); assert(!(await R('!!d.dlg')), 'the talk ends'); };
  const near = (x, z) => R(`const p=d.aims.free(${x},${z});d.body.place(p.x,p.z,p.y);return 1`);
  await R("G.renderEvery=1e6;const s=S.odyssey;S.settings.quality='low';Object.assign(s,{revealed:true,name:'Ada',lampsLit:0});Object.assign(s.flags,{arrived:true,metWren:true,metCass:true,metCassius:true,metPainter:true,stairWren:true,lensSeen:true});S.rel.cassius.met=S.rel.wren.met=true;S.loops=2;return 1");
  const facet = async (frame, verb, an = '') => { await R(`Object.assign(S.refraction,{aim:false,told:[],recognised:2,plan:{n:3,seed:1,frame:'${frame}',verb:'${verb}',missing:'moon',muts:[],atmos:{weather:'snow'},chunks:{},bends:['mortimer-mayor','fennimore-fish','wren-pretends'],anomaly:'${an}'}});S.odyssey.quests={['q_'+'${frame}']:'active'};return 1`); };
  await facet('night', 'hush'); await R("G.travel('nexus3d');return 1"); await until("r.id==='nexus3d'&&d.pz&&d.pz.diverModel&&d.pz.diverModel.ready"); await g.advance(1);

  // a flame, five cold lamps
  const st = await R('return d.aims.stands.map(q=>[q.group.position.x,q.group.position.z])'); assert(st.length === 6, 'five cold lamps and one to light them from'); await near(st[5][0] + 1, st[5][1]); await g.advance(0.4); assert((await R('d.aims.flame')) > 20, 'the flame is in your hands');
  for (let i = 0; i < 5; i++) { await near(st[i][0] + 1.2, st[i][1] + 0.6); await g.advance(0.4); if (i < 4) assert((await R('d.aims.lit')) === i + 1, 'lamp ' + (i + 1)); } await g.shot('42-night'); await talk(); assert(await R('S.refraction.aim'), 'the Long Night is done');

  // sitting down
  await facet('quiet', 'sit'); await g.advance(0.3);
  for (const [x, z] of [[0, 5], [0, 14], [-27, 4], [11, 5], [3, -11], [44, 16]]) { await near(x, z); await g.advance(0.3); await draw(60); await g.page.keyboard.press('KeyR'); await g.advance(7.6); if (await R('!!d.dlg')) break; await g.page.keyboard.down('KeyW'); await g.advance(0.25); await g.page.keyboard.up('KeyW'); await draw(1e6); }
  await talk(); assert(await R('S.refraction.aim'), 'the Quiet One is done');

  // the paper, both sides; and what changed is what they talk about
  await near(3.5, -11.9); await g.advance(0.3); await R("d.interact('paper');return 1"); await draw(1); await g.advance(0.2); assert((await R('d.panel')) === 'paper', 'the paper opens'); await g.shot('42-paper'); await g.page.keyboard.press('ArrowRight'); await g.advance(0.2); await g.shot('42-found'); await g.page.keyboard.press('Escape'); await g.advance(0.2); assert(!(await R('d.panel')), 'and shuts');

  // the helmet on the Stair, the names, and the street goes on
  await R("S.refraction.notes=['Feed the heron.'];S.refraction.eras={festival:'heron',coral:'song',fair:'win',launch:'ask'};S.refraction.ending=false;G.renderEvery=1e6;G.travel('refraction');return 1"); await until("r.id==='refraction'&&d.mode==='stair'&&!d.wiping"); await R(`d.stair.m=${12.22 * (Math.PI / 2) * 3.95};d.stair.cut();return 1`); await g.advance(0.3); await g.page.keyboard.press('KeyE'); await g.advance(0.3); assert((await R('d.dlg&&d.dlg.scene.id')) === 'helmet', 'there is a helmet, and it’s your size'); await talk(); await until("d.mode==='credits'&&!d.wiping"); await draw(4); await g.advance(12); await draw(1); await g.advance(0.05); await g.shot('42-names'); await g.page.keyboard.press('Escape'); await g.advance(0.2); await until("r.id==='nexus3d'"); assert(await R('S.refraction.ending'), 'it happens once');
};
