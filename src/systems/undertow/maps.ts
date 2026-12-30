// The Undertow's rooms (docs/worlds/undertow.md). A room is 20 × 11 tiles; its walls are two thick, so what is drawn here is
// the 16 × 7 inside. Doors stand in the middle of each side.
//   . floor   , worn floor   # wall   ~ a drop   < > ^ v moving water   B a block to push   H iron to haul   P a post   _ a plate
//   T a cold torch   W kelp   G glass   S a crystal to strike   r raised pegs   l lowered pegs   * a jar   " weed
//   c crab  u urchin (across)  n urchin (up and down)  j jelly  e eel  h husk  s spitter  m mite  d a door that walks   1-9 see `put`
export type Dir = 'n' | 's' | 'e' | 'w';
/** o open, k wants a key, K wants the great key, s shut until the room is solved, g glass, t kelp, W the three weights */
export type DoorKind = 'o' | 'k' | 'K' | 's' | 'g' | 't' | 'W';
export type Tool = 'bell' | 'anchor' | 'lamp';
export type Thing =
  | { k: 'chest'; has: Tool | 'key' | 'bigkey' | 'air' | 'pearls' | 'map' | 'plate'; when?: 'solved' }
  | { k: 'stairs'; to: AreaId; room: string; out?: boolean }
  | { k: 'sign' | 'chalk'; text: string }
  | { k: 'npc'; who: 'clerk' | 'hermit' | 'sailor'; }
  | { k: 'stone'; note: number }
  | { k: 'boss'; who: 'sluice' | 'choir' | 'weaver' | 'hole' }
  | { k: 'weight' | 'bell' | 'coat' | 'home' | 'statue' };
export type AreaId = 'cistern' | 'sluice' | 'choir' | 'kelp' | 'wreck';
export interface RoomDef { id: string; at: [number, number]; doors: Partial<Record<Dir, DoorKind>>; plan: string[]; put?: Record<string, Thing>; /** what solves it */ solve?: 'foes' | 'plates' | 'torches' | 'stones' | 'boss'; dark?: boolean; name?: string; /** needs a tool to cross */ needs?: Tool }
export interface AreaDef { id: AreaId; name: string; sub: string; start: string; rooms: RoomDef[] }

export const AREAS: Record<AreaId, AreaDef> = {
  cistern: { id: 'cistern', name: 'THE UNDERTOW', sub: 'IT WAS NEVER A DRAIN', start: 'drain', rooms: [
    { id: 'kelpgate', at: [0, 0], doors: { e: 'o', s: 'o' }, name: 'THE GREEN DOOR', put: { 1: { k: 'stairs', to: 'kelp', room: 'nave' }, 2: { k: 'chalk', text: 'NOT THIS ONE.' } }, plan: [
      '"".####1####."".', '"..#...2...#..".', '...#.......#....', '................', '.".........."...', '"..*..""..*...".', '""............""'] },
    { id: 'garden', at: [1, 0], doors: { w: 'o', e: 'o' }, name: 'THE DROWNED GARDEN', needs: 'anchor', plan: [
      '""..~~~~~~~~..""', '"...~~~~~~~~...m', '....~~~~~~~~....', '..P.~~~~~~~~.P..', '....~~~~~~~~....', '"m..~~~~~~~~..."', '""..~~~~~~~~..""'] },
    { id: 'drain', at: [2, 0], doors: { w: 'o', e: 'o', s: 'o' }, name: 'UNDER THE DRAIN', put: { 1: { k: 'home' }, 2: { k: 'sign', text: 'NO ENTRY. NO EXIT. OTHERWISE, WELCOME. OFFICE OF DRAINS, SOUTH AND WEST.' } }, plan: [
      '#......11......#', '................', '..2..........*..', '................', '..,..........,..', '"..............*', '#"............"#'] },
    { id: 'baths', at: [3, 0], doors: { w: 'o', e: 'o' }, name: 'THE OLD BATHS', plan: [
      '................', '..>>>>v..c......', '..^~~~v.....,...', '..^~~~v.........', '..^~~~v...,...c.', '..^<<<<.........', '.........*.*....'] },
    { id: 'sluicegate', at: [4, 0], doors: { w: 'o', s: 'g' }, name: 'THE SLUICE GATE', put: { 1: { k: 'stairs', to: 'sluice', room: 'mouth' }, 2: { k: 'chalk', text: 'NOT THIS ONE. TOO LOUD.' } }, plan: [
      '..####.1.####...', '..#vv..2..vv#...', '...vv.....vv....', '...vv.....vv....', '...vv..c..vv....', '...vv.....vv..*.', '...~~.....~~..**'] },
    { id: 'pipe', at: [0, 1], doors: { n: 'o', e: 'o', s: 'g' }, name: 'THE LONG PIPE', plan: [
      '#######..#######', '.......u........', '.##############.', '................', '.##############.', '........u.......', '######....######'] },
    { id: 'office', at: [1, 1], doors: { w: 'o', e: 'o' }, name: 'THE OFFICE OF DRAINS', put: { 1: { k: 'npc', who: 'clerk' }, 2: { k: 'npc', who: 'hermit' }, 3: { k: 'sign', text: 'TAKE A NUMBER. THE NUMBERS ARE GONE. TAKE ONE ANYWAY.' } }, plan: [
      '######1#########', '......,.....#..#', '.3..........#2.#', '................', '..#.#.#.#.......', '................', '..#.#.#.#......*'] },
    { id: 'crossing', at: [2, 1], doors: { n: 'o', w: 'o', e: 'o', s: 'W' }, name: 'THE CROSSING', put: { 1: { k: 'statue' }, 2: { k: 'sign', text: 'THREE WEIGHTS AND IT GOES DOWN. WHAT GOES DOWN IS NOT SPECIFIED.' } }, plan: [
      '#..............#', '................', '....#......#....', '.......11.......', '....#......#....', '...2............', '#..............#'] },
    { id: 'race', at: [3, 1], doors: { w: 'o', e: 'o', s: 't' }, name: 'THE RACE', plan: [
      '"..c.......c..."', '..>>>>>>>>>>>>v.', '.............,v.', '..............v.', '..,...........v.', '..^<<<<<<<<<<<<.', '".............."'] },
    { id: 'coralmouth', at: [4, 1], doors: { n: 'g', w: 'o' }, name: 'THE PINK CAVE', put: { 1: { k: 'stairs', to: 'choir', room: 'porch' }, 2: { k: 'chalk', text: 'NOT THIS ONE. THEY WANTED ME TO JOIN.' } }, plan: [
      '..........""....', '..j.............', '.....#####......', '.....#.1.#...j..', '.....#...#......', '.......2........', '"..............*'] },
    { id: 'nook', at: [0, 2], doors: { n: 'g' }, name: 'A NOOK', put: { 1: { k: 'chest', has: 'air' }, 2: { k: 'chalk', text: 'SAT HERE A WHILE. GOOD NOOK. WREN WOULD LIKE IT.' } }, plan: [
      '####........####', '###..........###', '##............##', '##.....1......##', '##............##', '###....2.....###', '####""....""####'] },
    { id: 'stairdown', at: [2, 2], doors: { n: 'W' }, name: 'THE STAIR DOWN', put: { 1: { k: 'stairs', to: 'wreck', room: 'deck' }, 2: { k: 'chalk', text: 'DOWN, THEN. IF THIS ONE IS NOT IT I WILL GO HOME.' } }, plan: [
      '###..........###', '##............##', '#...~~....~~...#', '#...~~.11.~~...#', '#...~~....~~...#', '##.....2......##', '###..........###'] },
    { id: 'darkfield', at: [3, 2], doors: { n: 't', e: 'o' }, name: 'A FIELD OF NOTHING', dark: true, plan: [
      '....#....~~.....', '.m..#....~~..m..', '....###..~~.....', '................', '...~~...###.....', '.m.~~.....#...m.', '...~~.....#.....'] },
    { id: 'hoard', at: [4, 2], doors: { w: 'o' }, name: 'SOMEBODY’S SAVINGS', put: { 1: { k: 'chest', has: 'air' }, 2: { k: 'chest', has: 'pearls' } }, plan: [
      '*.*.........*.*.', '.*...........*.*', '......~~~~......', '......~12~......', '......~..~......', '.*...........*..', '*.*.........*.*.'] },
  ] },

  sluice: { id: 'sluice', name: 'THE SLUICE', sub: 'LEVEL WITH THE WATER', start: 'mouth', rooms: [
    { id: 'mouth', at: [1, 2], doors: { n: 'o' }, put: { 1: { k: 'stairs', to: 'cistern', room: 'sluicegate', out: true } }, plan: [
      '#..............#', '...*........*...', '................', '......,..,......', '................', '..c..........c..', '#......11......#'] },
    { id: 'wheel', at: [1, 1], doors: { s: 'o', w: 'o', e: 'k', n: 'K' }, name: 'THE WHEEL ROOM', put: { 1: { k: 'sign', text: 'A KEY OPENS ONE DOOR. THE GREAT KEY OPENS THE GREAT DOOR. THIS IS THE SYSTEM.' } }, plan: [
      '................', '..>>>>>..>>>>>..', '..^..#....#..v..', '..^..#..1.#..v..', '..^..#....#..v..', '..^<<<....<<<<..', '................'] },
    { id: 'pens', at: [0, 1], doors: { e: 'o', n: 'o' }, name: 'THE PENS', solve: 'foes', put: { 1: { k: 'chest', has: 'key', when: 'solved' } }, plan: [
      '.....#....#.....', '..c..#....#..c..', '.....#....#.....', '.........1......', '.....#....#.....', '..c..#....#..c..', '.....#....#.....'] },
    { id: 'plates', at: [0, 0], doors: { s: 'o' }, name: 'TWO STONES', solve: 'plates', put: { 1: { k: 'chest', has: 'map', when: 'solved' } }, plan: [
      '................', '...._......_....', '................', '.......1........', '....B......B....', '................', '................'] },
    { id: 'slides', at: [2, 1], doors: { w: 'k', e: 's', n: 'o' }, name: 'THE SLIDES', solve: 'foes', plan: [
      '......n....n....', '..............c.', '..##..##..##....', '................', '..##..##..##....', '..............c.', '................'] },
    { id: 'bellroom', at: [3, 1], doors: { w: 's', s: 'g' }, name: 'THE QUIET ROOM', put: { 1: { k: 'chest', has: 'bell' }, 2: { k: 'sign', text: 'IT’S DANGEROUS TO BE QUIET. TAKE THIS.' } }, plan: [
      '######....######', '#####......#####', '#...#..1...#...#', '...............#', '#...........2..#', '#####......#####', '######....######'] },
    { id: 'cellar', at: [3, 2], doors: { n: 'g' }, name: 'BEHIND THE GLASS', put: { 1: { k: 'chest', has: 'air' }, 2: { k: 'chalk', text: 'HEARD SINGING. NOT HER.' } }, plan: [
      '................', '..,..........,..', '....GGGGGGGG....', '....G..1...G....', '....GGGGGGGG....', '..........2.....', '................'] },
    { id: 'stones', at: [2, 0], doors: { s: 'o' }, name: 'LOW, MIDDLE, HIGH', solve: 'stones', put: { 1: { k: 'stone', note: 0 }, 2: { k: 'stone', note: 1 }, 3: { k: 'stone', note: 2 }, 4: { k: 'chest', has: 'bigkey', when: 'solved' }, 5: { k: 'sign', text: 'LOW. MIDDLE. HIGH. LIKE GETTING OUT OF BED.' } }, plan: [
      '................', '..2..........1..', '................', '.......4........', '................', '..5....3........', '................'] },
    { id: 'keeper', at: [1, 0], doors: { s: 'K' }, name: 'THE SLUICEKEEPER', solve: 'boss', put: { 1: { k: 'boss', who: 'sluice' }, 2: { k: 'weight' } }, plan: [
      '................', '................', '...##......##...', '.......12.......', '...##......##...', '................', '................'] },
  ] },

  choir: { id: 'choir', name: 'THE CORAL CHOIR', sub: 'PLEASE DO NOT APPLAUD', start: 'porch', rooms: [
    { id: 'porch', at: [0, 1], doors: { e: 'o' }, put: { 1: { k: 'stairs', to: 'cistern', room: 'coralmouth', out: true }, 2: { k: 'sign', text: 'REHEARSAL IN PROGRESS SINCE BEFORE THE SEA.' } }, plan: [
      '#..............#', '..j.........j...', '................', '1...............', '......2.........', '..*...........*.', '#.............**'] },
    { id: 'cloister', at: [1, 1], doors: { w: 'o', n: 'k', s: 'o', e: 'o' }, name: 'THE CLOISTER', plan: [
      '................', '..#.#.#..#.#.#..', '......c.........', '................', '.........c......', '..#.#.#..#.#.#..', '................'] },
    { id: 'combs', at: [1, 2], doors: { n: 'o' }, name: 'THE COMBS', put: { 1: { k: 'chest', has: 'key' } }, plan: [
      '................', '#u.............#', '################'.replace(/#(?=#{0}$)/, '.'), '#.............u#', '.###############', '#u.............#', '.......1........'] },
    { id: 'vestry', at: [1, 0], doors: { s: 'k' }, name: 'THE VESTRY', solve: 'foes', put: { 1: { k: 'chest', has: 'anchor', when: 'solved' }, 2: { k: 'sign', text: 'RING, AND THEY LOWER THEIR SHIELDS. IT IS ONLY MANNERS.' } }, plan: [
      '.......1........', '...h........h...', '................', '.....#....#.....', '................', '..2.....h.......', '................'] },
    { id: 'gap', at: [2, 1], doors: { w: 'o', e: 'K', n: 'o', s: 'o' }, name: 'THE GAP', needs: 'anchor', plan: [
      '...~~~....~~~...', '...~~~....~~~...', '...~~~....~~~...', '.P.~~~.PP.~~~.P.', '...~~~....~~~...', '...~~~....~~~...', '...~~~....~~~...'] },
    { id: 'pegs', at: [2, 0], doors: { s: 'o' }, name: 'UP AND DOWN', put: { 1: { k: 'chest', has: 'bigkey' } }, plan: [
      '....r....l......', '....r....l......', '.S..r..S.l....1.', '....r....l......', '....r....l...###', '....r....l......', '....r....l....S.'] },
    { id: 'iron', at: [2, 2], doors: { n: 'o' }, name: 'THE SCALES', solve: 'plates', needs: 'anchor', put: { 1: { k: 'chest', has: 'air', when: 'solved' }, 2: { k: 'chalk', text: 'IRON COMES IF YOU PULL. DOORS DO NOT.' } }, plan: [
      '................', '..2.............', '................', '..._......~~~~~.', '..........~H..~.', '..........~~~~~.', '.......1........'] },
    { id: 'stalls', at: [3, 1], doors: { w: 'K' }, name: 'THE CHOIR', solve: 'boss', put: { 1: { k: 'boss', who: 'choir' }, 2: { k: 'weight' } }, plan: [
      '................', '................', '................', '..............1.', '.......2........', '................', '................'] },
  ] },

  kelp: { id: 'kelp', name: 'THE KELP TEMPLE', sub: 'NOBODY IS WATCHING. IT IS TRYING TO', start: 'nave', rooms: [
    { id: 'nave', at: [2, 2], doors: { n: 'o' }, put: { 1: { k: 'stairs', to: 'cistern', room: 'kelpgate', out: true } }, plan: [
      '"".#........#."".'.slice(0, 16), '"..#........#...', '...#........#...', '...........j....', '...#........#...', '"..#........#..."'.slice(0, 16), '""......11....""'] },
    { id: 'loom', at: [2, 1], doors: { s: 'o', w: 'o', e: 'k', n: 't' }, name: 'THE LOOM', put: { 1: { k: 'sign', text: 'IT WAS SHY, SO THEY BUILT IT A TEMPLE WITH NO WINDOWS.' } }, plan: [
      '"..............."'.slice(0, 16), '..WWW......WWW..', '..W..........W..', '......1.........', '..W..........W..', '..WWW......WWW..', '"..............."'.slice(0, 16)] },
    { id: 'eels', at: [1, 1], doors: { e: 'o', w: 'o' }, name: 'THE EEL WALL', solve: 'foes', put: { 1: { k: 'chest', has: 'key', when: 'solved' } }, plan: [
      '#e####e####e####', '................', '................', '......,1..,.....', '................', '................', '####e####e####e#'] },
    { id: 'raft', at: [0, 1], doors: { e: 'o', n: 'o' }, name: 'POSTS', needs: 'anchor', plan: [
      '..P....~~~~~~~~~', '.......~~~~~~~~~', '~~~~~~~~~~~~~~~~', '~~~~~~~~P~~~~~..', '~~~~~~~~~~~~~~.P', '~~~~~~~~~~~~~~..', '~~~~~~~~~~~~~~..'] },
    { id: 'lamproom', at: [0, 0], doors: { s: 'o' }, name: 'LIGHTS OUT', dark: true, put: { 1: { k: 'chest', has: 'lamp' }, 2: { k: 'sign', text: 'IT IS DARK. TAKE THIS, AND IT WILL BE LESS SO.' } }, plan: [
      '....#......#....', '.m..#..1...#..m.', '....#......#....', '....##.2..##....', '................', '..m..........m..', '................'] },
    { id: 'torches', at: [3, 1], doors: { w: 'k', n: 's' }, name: 'FOUR COLD TORCHES', dark: true, solve: 'torches', plan: [
      '................', '..T..........T..', '......s..s......', '................', '....##....##....', '..T..........T..', '................'] },
    { id: 'reliquary', at: [3, 0], doors: { s: 's' }, name: 'THE RELIQUARY', dark: true, put: { 1: { k: 'chest', has: 'bigkey' }, 2: { k: 'chalk', text: 'SOMETHING HERE IS SHY. I KNOW HOW IT FEELS.' } }, plan: [
      '................', '..WWWWWWWWWWWW..', '..W..........W..', '..W....1.....W..', '..W..........W..', '..WWWWWWWWWWWW..', '.......2........'] },
    { id: 'choke', at: [2, 0], doors: { s: 't', w: 'K' }, name: 'THE THICKET', dark: true, put: { 1: { k: 'chest', has: 'air' } }, plan: [
      'WWWWWWWWWWWWWWWW', 'W.j..WW..WW..j.W', '..WW.....WW..1WW', '..WWWW..WW..WWWW', '..WW.....W....WW', 'W....WW.....WW.W', 'WWWWWW....WWWWWW'] },
    { id: 'web', at: [1, 0], doors: { e: 'K' }, name: 'THE WEAVER', dark: true, solve: 'boss', put: { 1: { k: 'boss', who: 'weaver' }, 2: { k: 'weight' } }, plan: [
      '................', '...T........T...', '................', '.......12.......', '................', '...T........T...', '................'] },
  ] },

  wreck: { id: 'wreck', name: 'THE FIRST BELL', sub: 'ALL HANDS ACCOUNTED FOR', start: 'deck', rooms: [
    { id: 'deck', at: [0, 0], doors: { e: 'o' }, name: 'THE DECK', dark: true, put: { 1: { k: 'stairs', to: 'cistern', room: 'stairdown', out: true }, 2: { k: 'sign', text: 'THE PLATE ON THE BRIDGE SAYS FIRST BELL. SOMEBODY HAS KEPT IT POLISHED. NOBODY COULD HAVE.' } }, plan: [
      '................', '..#..........#..', '................', '1.......2.......', '................', '..#..........#..', '................'] },
    { id: 'bridge', at: [1, 0], doors: { w: 'o', s: 'o' }, name: 'THE BRIDGE', dark: true, put: { 1: { k: 'npc', who: 'sailor' }, 2: { k: 'sign', text: 'THE TELEGRAPH IS SET TO STOP. IT WAS SET WITH BOTH HANDS.' } }, plan: [
      '....########....', '...2........1...', '................', '..h..........h..', '................', '...#........#...', '................'] },
    { id: 'companion', at: [1, 1], doors: { n: 'o', w: 'o', e: 'o' }, name: 'THE COMPANIONWAY', dark: true, plan: [
      '..#..........#..', '..#...s..s...#..', '..#..........#..', '................', '..#..........#..', '..#..~~~~~~..#..', '..#..~~~~~~..#..'] },
    { id: 'cabins', at: [0, 1], doors: { e: 'o' }, name: 'FORTY-ONE HAMMOCKS', dark: true, put: { 1: { k: 'chest', has: 'plate' }, 2: { k: 'sign', text: 'ALL THE HAMMOCKS ARE MADE. EVERY ONE.' } }, plan: [
      '..#.#.#.#.#.#...', '..#.#.#.#.#.#...', '................', '.1.....2........', '................', '..#.#.#.#.#.#...', '..#.#.#.#.#.#...'] },
    { id: 'galley', at: [2, 1], doors: { w: 'o', n: 'g', s: 'k' }, name: 'THE GALLEY', dark: true, solve: 'foes', put: { 1: { k: 'chest', has: 'key', when: 'solved' } }, plan: [
      '................', '.*.*.*....*.*.*.', '....h......h....', '.......1........', '....m..mm..m....', '..####....####..', '................'] },
    { id: 'signals', at: [2, 0], doors: { s: 'g' }, name: 'THE SIGNAL ROOM', dark: true, put: { 1: { k: 'chest', has: 'air' }, 2: { k: 'sign', text: 'THE LAST SIGNAL IS STILL IN THE LAMP. FLOOD YOUR HOLD. UNDER IT, IN PENCIL: WILL DO.' } }, plan: [
      '#####......#####', '#...........#..#', '#..2.....1..#..#', '#...........#..#', '#..............#', '#..............#', '######....######'] },
    { id: 'lockers', at: [2, 2], doors: { n: 'k', w: 'o' }, name: 'THE LOCKERS', dark: true, needs: 'anchor', plan: [
      '................', '.d..d......d..d.', '................', '..P.~~~~~~~~~.P.', '....~~~~~~~~~...', '....~~~~~~~~~...', '....~~~~~~~~~...'] },
    { id: 'doors', at: [1, 2], doors: { e: 'o', w: 'o' }, name: 'THE CORRIDOR OF DOORS', dark: true, put: { 1: { k: 'chalk', text: 'NOT THIS ONE.' }, 2: { k: 'chalk', text: 'NOT THIS ONE EITHER.' }, 3: { k: 'chalk', text: 'THIS ONE. (THERE IS NO HANDLE ON THIS SIDE.)' }, 4: { k: 'coat' } }, plan: [
      '#D#D#D#D#D#D#D#D', '.1...2.......34.', '................', '................', '..........d.....', '................', 'D#D#D#D#D#D#D#D#'] },
    { id: 'hold', at: [0, 2], doors: { e: 'o' }, name: 'THE HOLD', solve: 'boss', put: { 1: { k: 'boss', who: 'hole' }, 2: { k: 'bell' } }, plan: [
      'P..............P', '..T..........T..', '......~~~~......', '......~12~......', '......~~~~......', '..T..........T..', 'P..............P'] },
  ] },
};
export const roomOf = (a: AreaId, id: string) => AREAS[a].rooms.find((r) => r.id === id)!, roomAt = (a: AreaId, x: number, y: number) => AREAS[a].rooms.find((r) => r.at[0] === x && r.at[1] === y);
export const STEP: Record<Dir, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }, BACK: Record<Dir, Dir> = { n: 's', s: 'n', e: 'w', w: 'e' };
