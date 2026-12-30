// Three creatures in the Deep who remember a day that's over: the crab lets you by (unless you bite), five morays swim with you,
// and the Pale Mother stops for her song.
const assert = require('node:assert');
exports.name = '40-kept-promises'; exports.options = {};
exports.run = async (g) => {
  const ev = (js) => g.eval(new Function('const g=__odyssey,D=g.deep,G=D.G,S=g.state;' + js));
  await ev('const s=S.odyssey;S.settings.quality="low";s.revealed=true;s.name="Ada";s.lampsLit=12;s.flags.arrived=true;D.SAVE.cleared=6;D.SAVE.form=2;return 1');
  for (let i = 0; i < 60 && !(await ev('return g.current.id==="deep"&&G.state==="map"')); i++) await g.advance(0.2);
  const arena = async (si, flag, on = true) => { await ev(`Object.assign(S.odyssey.flags,{snapjawFriend:false,morayFive:false,paleSong:false});S.odyssey.flags.${flag}=${on};D.startStage(${si});G.introT=0;D.PL.x=D.PL.px=D.LV.arena.x0+260;D.PL.y=D.PL.py=D.LV.midAt(D.PL.x);D.PL.hp=D.PL.maxHp;return 1`); await g.advance(3.6); };

  // he lets you by, and the stage counts as cleared
  await arena(0, 'snapjawFriend'); const hp0 = await ev('return D.PL.hp'); await g.advance(3.4); await g.shot('40-he-lets-you-by'); assert.equal(await ev('return D.PL.hp'), hp0, 'he does nothing to you');
  await g.advance(5); assert.ok(await ev('return !G.boss||G.boss.dead'), 'he goes'); await g.advance(3); assert.notEqual(await ev('return G.state'), 'play', 'and that is the stage done');
  // bite him, and it's an ordinary fight
  await arena(0, 'snapjawFriend'); await ev('G.boss.bite(G.boss.x,G.boss.y-60,40,1);return 1'); await g.advance(0.2); assert.equal(await ev('return G.boss.calm'), 0); await g.advance(3); assert.ok(await ev('return G.boss&&!G.boss.dead'));
  // without the promise nobody has changed
  await arena(0, 'snapjawFriend', false); assert.equal(await ev('return G.boss.calm===undefined'), true);

  // five of them, behind you
  await ev("Object.assign(S.odyssey.flags,{snapjawFriend:false,morayFive:true});D.startStage(1);G.introT=0;return 1"); await g.advance(0.3);
  assert.equal(await ev('return G.kept.five.length'), 5); await ev('const e=D.LV.enemies.filter(e=>!e.anchored&&e.x>700&&!["eel","urchin","jelly","minnow"].includes(e.type))[0];D.PL.x=D.PL.px=e.x-260;D.PL.y=D.PL.py=e.y;D.PL.inv=99;for(const m of G.kept.five){m.x=D.PL.x-40;m.y=D.PL.y;}return 1');
  await g.page.keyboard.down('KeyD'); await g.advance(2.2); await g.shot('40-five-morays'); await g.page.keyboard.up('KeyD'); await g.advance(3); assert.ok(await ev('return D.LV.enemies.concat(G.enemies).some(e=>e.dead||e.hp<(e.maxHp||99))'), 'they bite what wants you');

  // hold still, and hum
  await arena(3, 'paleSong'); await ev('D.PL.maxHp=40;D.PL.hp=40;return 1'); await g.advance(1); for (let i = 0; i < 60 && !(await ev('return G.boss&&G.boss.done')); i++) { if (i === 11) await g.shot('40-her-song'); await g.advance(0.5); }
  assert.ok(await ev('return G.boss.done>0'), 'she hears it out'); await g.advance(2.4); await g.shot('40-she-goes'); await g.advance(5); assert.ok(await ev('return !G.boss||G.boss.dead'));
};
