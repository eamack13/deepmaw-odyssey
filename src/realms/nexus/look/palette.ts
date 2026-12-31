// Every colour in Vey on the water (docs/hub-canals.md). The city is made of six things and two cloths, and nothing in this folder
// may have a colour of its own: tests/unit/hub-palette.test.ts reads the files and says so. Lights and doors are listed here too.
export const C = {
  // the six
  stone: 0xd8cbb0, rose: 0xc98f7c, ochre: 0xd2a765, cream: 0xdcc9a3, terra: 0xb8694c, tile: 0xa8573c, wood: 0x4a3426, green: 0x2f5a4c, gold: 0xc9a04a,
  /** tinted later */ plain: 0xffffff,
  // cloth, and domes
  linen: 0xe6d9ba, red: 0xa63d34, copper: 0x5f8f7c,
  // what grows
  leaf: 0x5a7a48, weed: 0x3e5a3c,
  // people
  skin: 0xe8c0a0, bone: 0xf0e6cc,
  // lights: lamps, windows, and the sea-coloured night
  lamp: 0xffb45e, window: 0xffb868, beam: 0xffe2a8, moon: 0xa9bfe8, sky: 0x31508a, skyLow: 0x4a6c92, skyHigh: 0x101e42, cloud: 0x5d6f9c, under: 0x5a4a3e, mist: 0x35606e,
  // the lagoon
  shallow: 0x2f8f8a, deep: 0x11454f, foam: 0xbfe0d2,
  // J
  blood: 0xc20d18, bloodDark: 0x8a0a12, dust: 0xff7a3a,
} as const;
/** the four plasters, in the order a street uses them */
export const PLASTER = [C.ochre, C.rose, C.cream, C.terra] as const;
/** blood, if you'd rather it weren't */
export const RAINBOW = [0xff6a6a, 0xffb45a, 0xffe66a, 0x7ae08a, 0x6ac4ff, 0xb48aff] as const;
export const css = (c: number, a = 1) => `rgba(${c >> 16}, ${(c >> 8) & 255}, ${c & 255}, ${a})`;
