// Nobody ever stands with their arms straight out: before, during and after a conversation, for everybody who talks in the square.
const { assert } = require('../lib.cjs');
exports.name = '46-people';
exports.options = {};
exports.run = async (g) => {
  const R = (js) => g.eval(new Function('const G=__odyssey,S=G.state,r=G.current,d=r&&r.debug;' + (js.includes('return') ? js : 'return ' + js)));
  const draw = (n) => R(`G.renderEvery=${n};return 1`);
  await R("G.renderEvery=1e6;const s=S.odyssey;S.settings.quality='low';Object.assign(s,{revealed:true,name:'Ada',lampsLit:3});Object.assign(s.flags,{arrived:true,metWren:true,metCass:true,metPainter:true});G.travel('nexus3d');return 1");
  for (let i = 0; i < 250 && !(await R("r.id==='nexus3d'&&d.pz&&!d.cine&&d.pz.diverModel&&d.pz.diverModel.ready&&d.pz.people.every((p)=>p.model.ready)")); i++) { await draw(1); await g.advance(0.1); await draw(1e6); await new Promise((q) => setTimeout(q, 50)); }
  /** how each person's arms are: null, or what's wrong */
  const arms = (when) => R(`const V=d.pz.camera.position.constructor,bad=[];const all=[...d.pz.people.map((p)=>[p.id,p.model.group]),['you',d.pz.diverModel.group]];let seen=0;for(const [id,gr] of all){gr.updateWorldMatrix(true,true);const at=(n)=>{let o=null;gr.traverse((q)=>{if(!o&&q.name===n)o=q;});return o&&o.getWorldPosition(new V());};const f=['l','r'].map((k)=>{const a=at('upperarm_'+k),b=at('hand_'+k);if(!a||!b)return null;seen++;return Math.abs(a.y-b.y)<0.14&&a.distanceTo(b)>0.42;});if(f[0]&&f[1])bad.push(id+' ${when}');if([gr.position.x,gr.position.y,gr.position.z].some((v)=>!isFinite(v)))bad.push(id+' nowhere');}return {bad,seen};`);
  const all = []; const look = async (w) => { const q = await arms(w); assert(q.seen >= 8, 'the arms were found: ' + q.seen); all.push(...q.bad); };
  await look('before');
  for (const id of ['wren', 'cassius', 'painter', 'brine']) {
    const ok = await R(`const sp=d.pz.spots.find((q)=>q.id==='${id}');if(!sp)return 0;d.body.place(sp.pos.x,sp.pos.z+1.4);d.interact('${id}');return !!d.dlg`); assert(ok, id + ' has something to say'); await draw(1);
    for (let k = 0; k < 7; k++) { await g.advance(0.25); await look('talking'); await R("const q=d.dlg;if(q&&!q.done){q.tick(99);if(q.choosing)q.choose(0);else q.advance();}return 1"); }
    await R('const q=d.dlg;let n=0;while(q&&!q.done&&n++<90){q.tick(99);if(q.choosing)q.choose(0);else q.advance();}return 1'); for (let i = 0; i < 6; i++) { await g.page.keyboard.press('Escape'); await g.advance(0.12); await look('after'); await R('d.panel=null;return 1'); }
    await draw(1e6);
  }
  assert(!all.length, 'arms straight out: ' + [...new Set(all)].join(', '));
};
