// Settings from the Nexus menu (sliders by keyboard, saved, heard) and the Account page (level, skills, challenges).
const { assert } = require('../lib.cjs');
module.exports.run = async (g) => {
  await g.eval(() => { const o = window.__odyssey, s = o.state; s.odyssey.revealed = true; s.odyssey.name = 'Ada'; Object.assign(s.odyssey.flags, { arrived: true, metWren: true, metPainter: true }); s.deep.cleared = 6; s.deep.stats.eaten = 1500; s.deep.stats.bosses = 6; s.sky.runs = 9; s.sky.totalDist = 9000; s.lore.found = ['TAB-I-1', 'TAB-I-2', 'TAB-I-3']; o.travel('nexus3d'); });
  await g.advance(3);
  const A = () => g.eval(() => window.__odyssey.state.account);
  assert((await A()).xp > 100, 'an old save’s past is worth experience'); assert((await A()).day.ids.length === 3, 'three challenges today');
  await g.eval(() => { window.__odyssey.current.debug.panel = 'menu'; }); await g.shot('account-menu');
  await g.eval(() => { window.__odyssey.current.debug.panel = 'account'; }); await g.shot('account-page');
  await g.eval(() => { const s = window.__odyssey.state; s.account.day.ids = ['runs']; s.sky.runs += 6; }); await g.advance(1.5);
  assert((await A()).day.done.includes('runs'), 'flying finishes the flying challenge'); await g.shot('account-done');
  await g.eval(() => window.__odyssey.openSettings()); await g.shot('settings');
  const st = () => g.eval(() => window.__odyssey.state.settings);
  await g.page.locator('#st-music').focus(); for (let i = 0; i < 4; i++) await g.page.keyboard.press('ArrowLeft');
  assert(Math.abs((await st()).music - 0.8) < 0.01, 'arrow keys move the slider, got ' + (await st()).music);
  assert(await g.eval(() => !window.__odyssey.deep.Input.keys.ArrowLeft), 'keys in the card never reach the game behind it');
  await g.page.locator('[data-m="1"]').click(); await g.page.locator('[data-q="low"]').click(); await g.page.keyboard.press('Escape');
  assert(await g.page.locator('#overlay.on').count() === 0, 'Esc closes it'); const v = await st(); assert(v.reducedMotion && v.quality === 'low', 'choices are kept');
  assert(await g.eval(() => JSON.parse(localStorage.getItem('deepmaw.odyssey')).settings.music) === 0.8, 'and saved');
  // the sliders reach the games: shake and flash scale down in the Deep too, and calm motion means no shake at all
  const feel = (shake, flash, calm) => g.eval(([a, b, c]) => { const o = window.__odyssey; Object.assign(o.state.settings, { shake: a, flash: b, reducedMotion: c }); return o.feel(); }, [shake, flash, calm]);
  assert((await feel(0.5, 0.2, false)).shake === 0.5 && (await feel(0.5, 0.2, false)).flash === 0.2, 'shake and flash follow their sliders');
  assert((await feel(1, 1, true)).shake === 0, 'calm motion: no shake');
  await g.advance(0.2); const mus = await g.eval(() => window.__odyssey.deep.audio.musBus?.gain.value); assert(mus === undefined || Math.abs(mus - 0.44) < 0.01, 'the music follows, got ' + mus);
};
