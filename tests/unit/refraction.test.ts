import { describe, it, expect } from 'vitest';
import { freshState, type GameState } from '../../src/state/gamestate';
import { importCode, exportCode, migrate, SAVE_KEY, storeState, loadState, type KV } from '../../src/state/save';
import { newFacet, cleanNote, STAYS, HALF, HANGS, sheet, reachedNow, PAST } from '../../src/refraction/newFacet';
import { FACET_KEY, aside, setAside, swapBack } from '../../src/refraction/backup';
import { planFacets, aimOk, mutCount, PANES, LIVE_POOL, type Pool } from '../../src/refraction/generator';
import { FRAMES, FRAME_IDS, VERBS, MISSING, PALETTES, AXES, HEIRLOOMS, contrast, owned } from '../../src/refraction/frames';
import { MUTATORS, MUT, FIRST30, LIVE, clash } from '../../src/refraction/mutators';
import { BENDS } from '../../src/refraction/bends';
import * as R from '../../src/refraction/rules';

const mem = (room = Infinity): KV & { data: Record<string, string> } => { const data: Record<string, string> = {}; return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { if (v.length > room) throw new Error('full'); data[k] = v; }, removeItem: (k) => { delete data[k]; } }; };

/** a save with something in every corner of it, so that nothing can go missing unnoticed */
function lived(): GameState {
  const s = freshState(1000, 77);
  Object.assign(s.deep, { pearls: 900, cleared: 6, form: 4, ending: true, muted: true, hard: true, relics: { reef: [true, true, false] }, stars: { reef: { clear: true } }, best: { reef: 80 } }); s.deep.up.fins = 5; s.deep.ab.glow = true; s.deep.stats.eaten = 412;
  Object.assign(s.odyssey, { revealed: true, revealedAt: 5, name: 'Testy', session: 1, chapter: 7, lampsLit: 12, nexusX: 9 });
  s.odyssey.flags = { metWren: true, metCass: true, hint_swim: 2, cos_lantern: true, chapter1Done: true, gallowFate: 'spared', deepLightBonus: 3, arrived: true, foldedPage: true }; s.odyssey.quests = { q_fly: 'done' };
  s.time = { total: 5000, byWorld: { ...s.time.byWorld, deep: 3000, skyward: 900, irontide: 700, grotto: 400 } };
  s.rel.wren = { aff: 61, met: true, seen: ['a'], romance: false }; s.rel.cassius = { aff: 31, met: true, seen: ['b', 'c'], romance: true }; s.rel.pip = { aff: 9, met: true, seen: [], romance: false };
  s.traits.warmth = 6; s.portrait.history = ['#ffe27a', '#aabbcc']; s.wallet = { tideMarks: 14, mats: { paper: 40, scrap: 9 } }; s.lore = { found: ['LOG-0002', 'WICK-1'], read: ['LOG-0002'] };
  s.sky.up.wings = 4; s.sky.runs = 30; s.sky.goal[0] = true; s.iron.won[0] = true; s.iron.battles = 6; s.iron.up.plates = 2; s.rush.rounds = { ...s.rush.rounds, x: 3 } as typeof s.rush.rounds; s.armada.won = { m1: true }; s.small.days = { d1: true };
  Object.assign(s.grotto, { glow: 5e4, ever: 9e5, helpers: { worm: 9 }, ups: ['polish'], moss: 4, sleeps: 2, dreams: ['DRM-1'], arrived: true, ach: ['first'], clicks: 800 });
  s.ledger = ['Testy']; s.account.xp = 5000; s.account.paid = 12; s.account.skills = { lore: 90 }; s.account.titles = ['Lamplighter']; s.wardrobe.own = ['s_moss']; s.wardrobe.wear = { suit: 's_moss' }; s.collections = { deep: 3 };
  s.settings = { quality: 'low', reducedMotion: true, music: 0.4, sound: 0.3, shake: 0, flash: 0.2, textSize: 0, colours: 'full', keys: {} }; s.refraction.eras = { festival: 'kelp', coral: 'post' }; s.refraction.notes = []; s.refraction.anomalies = ['typo'];
  return s;
}
const turn = (s: GameState, o = {}) => newFacet(s, planFacets(s)[0], 2000, o);

describe('newFacet: the exact table of what stays and what goes', () => {
  it('every part of the save is on exactly one list', () => {
    const all = Object.keys(freshState(0)), named = [...STAYS, ...HALF] as string[], goes = all.filter((k) => !named.includes(k));
    console.log('a new Facet keeps:', STAYS.join(', '), '\nkeeps in part:', HALF.join(', '), '\nlets go:', goes.join(', '));
    expect(named.filter((k) => !all.includes(k))).toEqual([]); expect(new Set(named).size).toBe(named.length);
    expect(goes).toEqual(['sky', 'iron', 'rush', 'armada', 'under', 'small']); // a new part of the save lands here until somebody decides otherwise
  });
  it('what stays is untouched', () => {
    const s = lived(), before = structuredClone(s), n = turn(s);
    expect(s).toEqual(before); // pure
    for (const k of STAYS) expect(n[k], k).toEqual(before[k]);
    expect(n.settings).toMatchObject({ quality: 'low', reducedMotion: true, music: 0.4, sound: 0.3, shake: 0, flash: 0.2 }); expect(n.wallet.tideMarks).toBe(14); expect(n.ledger).toEqual(['Testy']);
    expect(n.odyssey).toMatchObject({ name: 'Testy', revealed: true, revealedAt: 5, session: 2 }); expect(n.deep.muted).toBe(true);
  });
  it('what goes is as on the first day', () => {
    const n = turn(lived()), f = freshState(2000, 77);
    expect({ ...n.deep, muted: false }).toEqual(f.deep); for (const k of ['sky', 'iron', 'rush', 'armada', 'under', 'small'] as const) expect(n[k], k).toEqual(f[k]);
    expect(n.odyssey.quests).toEqual({}); expect(n.odyssey.lampsLit).toBe(0); expect(n.odyssey.chapter).toBe(0); expect(n.refraction.eras).toEqual({}); expect(n.refraction.told).toEqual([]);
    expect(n.odyssey.flags).toEqual({ metWren: true, metCass: true, hint_swim: 2, cos_lantern: true, arrived: true });
  });
  it('what is half remembered: a third of what people felt, half for Wren; the turtle’s moss and dreams', () => {
    const n = turn(lived());
    expect(n.rel.wren).toEqual({ aff: 31, met: true, seen: [], romance: false }); expect(n.rel.cassius).toEqual({ aff: 10, met: true, seen: [], romance: false }); expect(n.rel.pip.aff).toBe(3); expect(n.rel.bramble.met).toBe(false);
    expect(n.grotto).toMatchObject({ moss: 4, sleeps: 2, dreams: ['DRM-1'], arrived: true, glow: 0, ever: 0, helpers: {}, ups: [] });
  });
  it('the Refraction’s own memory grows', () => {
    const s = lived(), n = turn(s, { note: 'you owe her a cup', hang: ['cup', 'kettle'] }), rf = n.refraction;
    expect(n.loops).toBe(1); expect(rf.turned).toBe(1); expect(rf.notes).toEqual(['you owe her a cup']); expect(rf.heirlooms).toEqual(['cup', 'kettle']); expect(rf.anomalies).toEqual(['typo']); expect(rf.frames).toEqual(['return']); expect(rf.plan!.n).toBe(2);
    expect(rf.reached).toEqual(['deep', 'nexus', 'skyward', 'grotto', 'irontide', 'rush']); expect(rf.past[0]).toMatchObject({ n: 1, loved: 'cassius', lastLamp: 12, world: 'deep', eras: { festival: 'kelp', coral: 'post' }, note: 'you owe her a cup', stood: 'loved' });
    expect(rf.loreAt).toEqual({ 'LOG-0002': 1, 'WICK-1': 1 }); expect(n.rel.cassius.aff).toBe(25); expect(n.rel.gallow.met).toBe(true);
  });
  it('twice in a row, and after a save and a load', () => {
    const a = turn(lived(), { note: 'one' }), again = migrate(JSON.parse(JSON.stringify(a))); expect(again).toEqual(a); expect(importCode(exportCode(a))).toEqual(a);
    a.lore.found.push('SND-1'); a.sky.runs = 3; a.time.byWorld.armada = 50; const b = turn(a, { note: 'two' });
    for (const k of STAYS) expect(b[k], k).toEqual(a[k]); expect(b.loops).toBe(2); expect(b.odyssey.session).toBe(3); expect(b.refraction.notes).toEqual(['one', 'two']); expect(b.refraction.past.map((p) => p.n)).toEqual([1, 2]);
    expect(b.refraction.loreAt['SND-1']).toBe(2); expect(b.refraction.loreAt['WICK-1']).toBe(1); expect(b.refraction.reached).toContain('armada'); expect(b.sky.runs).toBe(0); expect(b.rel.wren.aff).toBe(16);
  });
  it('forty Facets later the save is still small', () => {
    let s = lived(); for (let i = 0; i < 50; i++) s = turn(s, { note: 'w'.repeat(90), hang: owned(s).slice(0, 3) });
    expect(s.refraction.past.length).toBe(PAST); expect(JSON.stringify(s.refraction).length).toBeLessThan(60_000);
  });
  it('an old save without the newer fields still turns', () => {
    const s = lived() as unknown as { refraction: Record<string, unknown> }; for (const k of ['greeted', 'recognised', 'told', 'base', 'aim', 'loreAt']) delete s.refraction[k];
    expect(turn(migrate(JSON.parse(JSON.stringify(s)))).loops).toBe(1);
  });
  it('the sheet lists every rule there is, and won’t name what goes missing in the first turn', () => {
    const s = lived(), p = planFacets(s)[0], q = sheet(s, p); expect(q.keep.length + q.half.length + q.lose.length).toBeGreaterThan(12); expect(q.takes).toBeNull(); expect(VERBS[q.gives]).toBeTruthy(); expect(sheet(s, { ...p, n: 3 }).takes).toBe(p.missing);
    for (const t of [...q.keep, ...q.half, ...q.lose]) expect(t.length).toBeLessThanOrEqual(44);
  });
  it('the note is one short plain line', () => { expect(cleanNote('  a\n\tb\u202e<b>  c ')).toBe('a b <b> c'); expect(cleanNote('x'.repeat(200)).length).toBe(60); });
  it('every heirloom does what it says', () => {
    expect(Object.keys(HANGS).sort()).toEqual(Object.keys(HEIRLOOMS).sort()); const n = (h: string) => turn(lived(), { hang: [h] });
    expect(Object.values(n('bolt').iron.up).some((v) => v === 1)).toBe(true); expect(n('page').sky.up.ramp).toBe(1); expect(n('oilcan').odyssey.lampsLit).toBe(1); expect(n('seed').refraction.eras).toEqual({ festival: 'kelp' }); expect(n('photo').rel.pip.aff).toBe(25); expect(n('helmet').deep.up.scales).toBe(1); expect(n('moss').grotto.glow).toBe(100);
    for (const h of Object.values(HEIRLOOMS)) { expect(h.does.length).toBeLessThanOrEqual(60); expect(h.said.length).toBeLessThanOrEqual(140); }
  });
  it('knows where you have been', () => expect(reachedNow(freshState(0))).toEqual(['deep', 'nexus']));
});

describe('the save from before', () => {
  it('is put aside whole, survives the rotating backups, and can be swapped back and forth', () => {
    const kv = mem(), s = lived(); storeState(kv, s, 1); expect(setAside(kv, s, 5)).toBe(true); const n = turn(s);
    for (let i = 1; i < 12; i++) storeState(kv, n, i * 601_000);
    expect(aside(kv)!.state).toEqual(migrate(JSON.parse(JSON.stringify(s))));
    const back = swapBack(kv, n, 9e9)!; expect(back.loops).toBe(0); expect(back.deep.pearls).toBe(900); expect(loadState(kv).state.loops).toBe(0); expect(aside(kv)!.state.loops).toBe(1);
    expect(swapBack(kv, back, 9e9 + 1)!.loops).toBe(1);
  });
  it('no room: says so, and nothing is lost', () => { const kv = mem(50); expect(setAside(kv, lived())).toBe(false); expect(aside(kv)).toBeNull(); expect(swapBack(kv, lived())).toBeNull(); });
  it('a damaged copy is not a copy', () => { const kv = mem(); kv.data[FACET_KEY] = '5|{oops'; kv.data[SAVE_KEY] = '{}'; expect(aside(kv)).toBeNull(); });
});

describe('the generator', () => {
  const ALL: Pool = { frames: FRAME_IDS, muts: FIRST30 };
  it('500 saves, 12 Facets each, keep every promise', () => {
    for (let seed = 0; seed < 500; seed++) {
      let s = freshState(0, seed * 31 + 1); s.odyssey.name = 'N' + seed; s.time.byWorld.deep = 100 + seed; s.time.byWorld.skyward = 50; s.time.byWorld.armada = 5; const frames: string[] = [];
      for (let k = 0; k < 12; k++) {
        const panes = planFacets(s, ALL), last = s.refraction.past.at(-1); expect(panes.length).toBe(PANES);
        const left = 12 - frames.length; if (k > 0 && left >= 3) expect(new Set(panes.map((p) => p.frame)).size).toBe(3);
        const p = panes[(seed + k) % 3]; frames.push(p.frame);
        expect(p.muts.length).toBe(mutCount(p.n)); for (const a of p.muts) for (const b of p.muts) if (a !== b) expect(clash(MUT[a], MUT[b]), a + b).toBe(false);
        expect(aimOk(p), JSON.stringify(p)).toBe(true); expect(FRAMES[p.frame].verbs).toContain(p.verb); if (FRAMES[p.frame].verbs.some((v) => !s.refraction.verbs.includes(v))) expect(s.refraction.verbs).not.toContain(p.verb);
        if (last?.atmos) for (const ax of ['palette', 'hour', 'weather'] as const) if (!(FRAMES[p.frame].atmos?.[ax] === last.atmos[ax])) expect(p.atmos[ax]).not.toBe(last.atmos[ax]);
        expect(p.bends.length).toBe(3); s = newFacet(s, p, 0);
      }
      expect(new Set(frames).size).toBe(12); expect(frames[0]).toBe('return');
    }
  }, 60_000);
  it('the same save sees the same panes; another one doesn’t', () => { const s = lived(); expect(planFacets(s)).toEqual(planFacets(structuredClone(s))); const t = lived(); t.portrait.seed = 5; expect(planFacets(t)).not.toEqual(planFacets(s)); });
  it('the first turn offers the Return three ways, and both of its verbs', () => { const p = planFacets(lived()); expect(p.every((x) => x.frame === 'return')).toBe(true); expect(new Set(p.map((x) => x.verb)).size).toBe(2); expect(new Set(p.map((x) => x.muts.join())).size).toBeGreaterThan(1); });
  it('only offers what is built', () => { let s = lived(); for (let i = 0; i < 20; i++) { for (const p of planFacets(s)) { expect(FRAMES[p.frame].ready).toBe(true); for (const m of p.muts) expect(LIVE).toContain(m); } s = turn(s); } expect(LIVE_POOL.frames.length).toBeGreaterThan(0); });
});

describe('the data', () => {
  it('112 mutators, each with a line that fits the sheet', () => { expect(MUTATORS.length).toBe(112); expect(new Set(MUTATORS.map((m) => m.id)).size).toBe(112); for (const m of MUTATORS) expect(m.text.length, m.id).toBeLessThanOrEqual(60); expect(FIRST30.length).toBe(30); for (const id of [...FIRST30, ...LIVE]) expect(MUT[id], id).toBeTruthy(); });
  it('frames are whole', () => { expect(FRAME_IDS.length).toBe(12); for (const f of Object.values(FRAMES)) { for (const v of f.verbs) expect(VERBS[v], v).toBeTruthy(); for (const m of f.missing) expect(MISSING[m], m).toBeTruthy(); expect(f.aim.length).toBeLessThanOrEqual(60); } });
  it('36 bends, twelve to a column, each a line of newspaper', () => { expect(BENDS.length).toBe(36); for (const c of [0, 1, 2]) expect(BENDS.filter((b) => b.col === c).length).toBe(12); for (const b of BENDS) expect(b.news.length, b.id).toBeLessThanOrEqual(100); });
  it('every palette can be read: text 4.5 : 1, an enemy 3 : 1', () => { expect(AXES.palette.length).toBe(10); for (const [k, p] of Object.entries(PALETTES)) { expect(contrast(p.ink, p.bg), k).toBeGreaterThanOrEqual(4.5); expect(contrast(p.warm, p.bg), k).toBeGreaterThanOrEqual(4.5); expect(contrast(p.foe, p.bg), k).toBeGreaterThanOrEqual(3); } });
});

describe('the first thirty, as rules', () => {
  it('d-tides: turns every 40 s and warns 3 s before', () => { expect(R.tideAt(10)).toEqual({ dir: 1, warn: 0 }); expect(R.tideAt(38.5).warn).toBeCloseTo(0.5); expect(R.tideAt(41).dir).toBe(-1); });
  it('d-gifts: feeding pays, even for the smallest', () => { expect(R.giftFor(0)).toBe(1); expect(R.giftFor(4)).toBe(5); });
  it('u-onekey: a door shuts for each that opens, never the way out', () => { expect(R.oneKey([true, false, false], 1)).toEqual([true, true, false]); expect(R.oneKey([true, true, false], 2)).toEqual([true, false, true]); let d = [true, false, false, false]; for (let i = 0; i < 40; i++) { d = R.oneKey(d, 1 + (i % 3)); expect(d[0]).toBe(true); expect(d.filter(Boolean).length).toBe(2); } });
  it('s-night: each stretch is lit once in 14 s, and never quite black', () => { for (const x of [0, 300, 850, 4000]) { let best = 0; for (let t = 0; t < 14; t += 0.1) { const v = R.nightSeen(t, x); expect(v).toBeGreaterThanOrEqual(0.06); best = Math.max(best, v); } expect(best).toBeGreaterThan(0.9); } });
  it('s-heavyair: thick low, thin high', () => { expect(R.airAt(0)).toBeCloseTo(1.7); expect(R.airAt(60)).toBeCloseTo(1); expect(R.airAt(900)).toBe(0.45); expect(R.airAt(30)).toBeGreaterThan(R.airAt(100)); });
  it('s-seaabove: up is down, twice is nothing', () => { expect(R.seaAbove.g(9.8)).toBe(-9.8); expect(R.seaAbove.y(R.seaAbove.y(30, 400), 400)).toBe(30); });
  it('s-inktrail: only the level bits hold you', () => { const p: [number, number][] = [[0, 50], [6, 50], [12, 51], [24, 52], [30, 40], [36, 20]]; const o = R.trailPlatforms(p); expect(o.length).toBe(2); expect(o[0]).toMatchObject({ x0: 0, x1: 12 }); });
  it('n-guests: fed means gone', () => { expect(R.feed({ hp: 10, maxHp: 10 }, 4)).toEqual({ hp: 6, fed: 0.4, leaves: false }); expect(R.feed({ hp: 2, maxHp: 10 }, 4).leaves).toBe(true); });
  it('n-onetower: one, and it can do the work of six', () => { expect(R.oneTower.mayBuild(0)).toBe(true); expect(R.oneTower.mayBuild(1)).toBe(false); expect(R.oneTower.power(9)).toBeGreaterThan(6); });
  it('n-recycle: once', () => { const m = R.recycle({ maxHp: 10 })!; expect(m).toMatchObject({ hp: 4, mine: true }); expect(R.recycle(m)).toBeNull(); });
  it('i-glass: a hit is the end, a graze isn’t', () => { expect(R.glassHit(30, 100)).toBe(Infinity); expect(R.glassHit(4, 100)).toBe(0); });
  it('i-moon', () => expect(R.MOON.g).toBeCloseTo(1 / 6));
  it('i-truce: whoever fires in it is an outlaw till the next', () => { expect(R.inTruce(5)).toBe(false); expect(R.inTruce(64)).toBe(true); expect(R.inTruce(80)).toBe(false); expect(R.truceShot(64, 'you', null)).toBe('you'); expect(R.truceShot(80, 'them', 'you')).toBe('you'); });
  it('i-smallmaus', () => { expect(R.SMALL_MAUS.scale).toBeLessThan(0.3); expect(R.SMALL_MAUS.seenFrom).toBeLessThan(1); });
  it('g-guests: neighbours matter, and a good cave beats a bad one', () => { expect(R.guestMood({ worm: 1, moss: 1 }, 'worm')).toBe(1.6); expect(R.guestMood({ worm: 1, choir: 1 }, 'worm')).toBe(0.7); expect(R.guestMood({}, 'worm')).toBe(1); });
  it('g-snow: moss sleeps, shrimp skate', () => { expect(R.snowRate('moss')).toBe(0); expect(R.snowRate('shrimp')).toBeGreaterThan(1); expect(R.snowRate('coral')).toBe(1); });
  it('g-tidal: comes and goes, and is fair', () => { let a = 0; for (let t = 0; t < 60; t++) a += R.glowTide(t); expect(a / 60).toBeGreaterThan(0.85); expect(a / 60).toBeLessThan(1.15); expect(R.glowTide(15)).toBe(3); expect(R.glowTide(45)).toBeCloseTo(0.1); });
  it('a-sky, a-tow, a-lamps', () => { expect(R.skySea(10, 100).y).toBe(90); expect([R.towState(5, 900), R.towState(0, 900), R.towState(0, 10)]).toEqual(['afloat', 'adrift', 'home']); expect(R.lampOrder([0.1, 0.1])).toBeNull(); expect(R.lampOrder([0.1, 0.1, 0.1])).toBe('follow'); expect(R.lampOrder([1, 0.1, 0.5, 0.1])).toBe('tow'); });
  it('w-hollow, w-fast, w-letters', () => { expect(R.hollowUp([0, 5, 0])).toEqual([-0, -1, -0]); expect(R.FAST_DAY).toBe(40); expect(R.mothLands(false, 1)).toEqual({ unread: 2, lost: 0 }); expect(R.mothLands(true, 1)).toEqual({ unread: 1, lost: 1 }); });
  it('r-kind', () => expect(R.kindScore([3, -2, 4])).toBe(7));
  it('x-rhyme: short, and it does rhyme on something', () => { for (const w of R.RHYMERS) for (let i = 0; i < 4; i++) expect(R.rhyme(w, i)!.length).toBeLessThanOrEqual(80); expect(R.rhyme('narr', 1)).toBeNull(); });
  it('z-onecolour, z-gentle', () => { expect(R.keepsColour('enemy')).toBe(true); expect(R.keepsColour('rock')).toBe(false); expect(R.gentle(3, 9)).toBe(1); expect(R.gentle(9, 3)).toBe(6); });
});
