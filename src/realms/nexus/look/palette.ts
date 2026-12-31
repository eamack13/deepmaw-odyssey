// Every colour in Vey on the water (docs/hub-canals.md). The city is made of six things and two cloths, and nothing in this folder
// may have a colour of its own: tests/unit/hub-palette.test.ts reads the files and says so. Lights and doors are listed here too.
// The hues are the plan's; Emmet saw them clean and found them too happy, so they are what's left after eighty years of rain and forms.
export const C = {
  // the six
  stone: 0xa89f8a, rose: 0x94705f, ochre: 0x9c8252, cream: 0xa89d82, terra: 0x7d5342, tile: 0x5e3a30, wood: 0x2f251f, green: 0x26392f, gold: 0x9a7b3c,
  /** boards that have been walked on and rained on until they went silver */ deck: 0x6b6053,
  /** tinted later */ plain: 0xffffff,
  // cloth, and domes
  linen: 0xb9ae92, red: 0x6e2420, copper: 0x486257,
  // what grows
  leaf: 0x4b5236, weed: 0x2c3a28,
  // people
  skin: 0xbcab95, bone: 0xe2d8ba, socket: 0x4a3a36, ink: 0x1c1a19, paper: 0xc9bf9f,
  // lights: lamps, windows, and the sea-coloured night
  lamp: 0xf2b458, window: 0xd9b45c, office: 0xc3cf9a, beam: 0xf2e6b8, moon: 0x9fb2c4, sky: 0x2c3a4c, skyLow: 0x4b5759, skyHigh: 0x0d141f, cloud: 0x4c5560, under: 0x5a4c34, mist: 0x3a4746,
  // the lagoon
  shallow: 0x3a6656, deep: 0x0f2a2b, foam: 0x9db0a0,
  // J
  blood: 0xa8060f, bloodDark: 0x4e0208, meat: 0x7a1a1c, gut: 0xa2504c, fat: 0xa98f6c, brain: 0xb07a72, dust: 0xff7a3a,
} as const;
/** the four plasters, in the order a street uses them */
export const PLASTER = [C.ochre, C.rose, C.cream, C.terra] as const;
/** blood, if you'd rather it weren't */
export const RAINBOW = [0xff6a6a, 0xffb45a, 0xffe66a, 0x7ae08a, 0x6ac4ff, 0xb48aff] as const;
export const css = (c: number, a = 1) => `rgba(${c >> 16}, ${(c >> 8) & 255}, ${c & 255}, ${a})`;
