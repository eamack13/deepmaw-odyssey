// How each part of Skyward looks: sky, sun, haze, sea, clouds and light, as data. Colours are what you see on screen.
// The six launch sites match ZONES in systems/skyward.ts, one mood each: morning lagoon, pink reef haze, green-gold
// cathedral light, a storm with a strip of day under it, moonlit plankton, and a burning evening.
export interface AirLook {
  sky: [top: string, mid: string, horizon: string]; glow: string; sun: [number, number, number]; sunR: number; sunCol: string; night: number; cirrus: number;
  sea: [shallow: string, deep: string]; wave: number; foam: number; glitter: number;
  /** what shows through the water: sand bars or reef (amount, colour); plankton light on the crests */
  bed: number; bedCol: string; plankton: number;
  cloud: { sun: string; shade: string; far: number; mid: number; alpha: number; low: number };
  haze: [near: number, far: number]; shafts: number;
  light: { sky: string; ground: string; hemi: number; key: string; keyI: number; rim: string; rimI: number };
  /** the rock of this coast, and what grows on it */
  rock: string; moss: string;
}

export const NEST_LOOK: AirLook = {
  sky: ['#2f8fe2', '#9ad8f6', '#f3f4e2'], glow: '#ffe2a8', sun: [0.4, 0.2, -1], sunR: 0.03, sunCol: '#fff3d2', night: 0, cirrus: 0.6,
  sea: ['#4fd6d2', '#1279ae'], wave: 0.55, foam: 0.7, glitter: 0.8, bed: 0.35, bedCol: '#dfe0a8', plankton: 0,
  cloud: { sun: '#fff4e0', shade: '#93a8d0', far: 22, mid: 3, alpha: 1, low: 0 },
  haze: [500, 9000], shafts: 0.35,
  light: { sky: '#dff2ff', ground: '#9ab070', hemi: 1.5, key: '#fff0d0', keyI: 2.6, rim: '#ffe6b8', rimI: 1.1 },
  rock: '#ffffff', moss: '#7fae3c',
};

export const ZONE_LOOKS: AirLook[] = [
  { // the Sunlit Shallows
    sky: ['#2a8ae0', '#8fd6f7', '#f2f7e4'], glow: '#ffe6a6', sun: [0.42, 0.21, -1], sunR: 0.03, sunCol: '#fff3cc', night: 0, cirrus: 0.55,
    sea: ['#52e2d2', '#0f7fb2'], wave: 0.6, foam: 0.75, glitter: 0.9, bed: 0.75, bedCol: '#f2e6b4', plankton: 0,
    cloud: { sun: '#fff6e4', shade: '#90a8d4', far: 24, mid: 9, alpha: 1, low: 0 },
    haze: [500, 8000], shafts: 0.3,
    light: { sky: '#d8f0ff', ground: '#4aa8a8', hemi: 1.35, key: '#fff0d4', keyI: 2.7, rim: '#ffe0a8', rimI: 1.4 },
    rock: '#ffffff', moss: '#86b23c' },
  { // the Coral Kingdom
    sky: ['#5f9fe8', '#f4b4d0', '#ffe9da'], glow: '#ffd0b0', sun: [0.5, 0.26, -1], sunR: 0.034, sunCol: '#fff0dc', night: 0, cirrus: 0.8,
    sea: ['#62d8e4', '#2f62b0'], wave: 0.7, foam: 0.7, glitter: 0.8, bed: 0.85, bedCol: '#ee7f9c', plankton: 0,
    cloud: { sun: '#fff0e6', shade: '#b494cc', far: 22, mid: 8, alpha: 1, low: 0 },
    haze: [350, 6000], shafts: 0.35,
    light: { sky: '#ffe4f0', ground: '#5a8ac0', hemi: 1.35, key: '#fff0e0', keyI: 2.5, rim: '#ffb8c8', rimI: 1.7 },
    rock: '#ffdccf', moss: '#e08a94' },
  { // the Kelp Cathedral
    sky: ['#5fa9b8', '#cfdc92', '#fdf4c4'], glow: '#fff0a0', sun: [0.32, 0.17, -1], sunR: 0.04, sunCol: '#fff6c8', night: 0, cirrus: 0.35,
    sea: ['#74c894', '#12483e'], wave: 0.75, foam: 0.55, glitter: 0.9, bed: 0.55, bedCol: '#4a7a2e', plankton: 0,
    cloud: { sun: '#fffbe0', shade: '#94ac94', far: 14, mid: 5, alpha: 0.85, low: 10 },
    haze: [180, 3400], shafts: 1,
    light: { sky: '#eef6c8', ground: '#3a6a50', hemi: 1.25, key: '#fff4c8', keyI: 2.5, rim: '#fff0a0', rimI: 1.8 },
    rock: '#c9ccb0', moss: '#6f9a34' },
  { // the Twilight Drop
    sky: ['#232c56', '#5f6296', '#e8b9a4'], glow: '#ffb080', sun: [0.4, 0.055, -1], sunR: 0.03, sunCol: '#ffd0a0', night: 0.12, cirrus: 0.2,
    sea: ['#5a7ca8', '#141d3c'], wave: 1.9, foam: 1.25, glitter: 0.55, bed: 0, bedCol: '#000000', plankton: 0,
    cloud: { sun: '#d8b8c8', shade: '#3f466e', far: 26, mid: 10, alpha: 1, low: 6 },
    haze: [260, 4200], shafts: 0.5,
    light: { sky: '#a8b0dc', ground: '#2c3458', hemi: 1.5, key: '#e8dcf0', keyI: 2.2, rim: '#ffb890', rimI: 1.9 },
    rock: '#8f8ea8', moss: '#5a6a58' },
  { // Midnight Hollow
    sky: ['#050817', '#0f1c4a', '#34508c'], glow: '#7f9ce0', sun: [0.4, 0.27, -1], sunR: 0.05, sunCol: '#eef2ff', night: 1, cirrus: 0.4,
    sea: ['#12457c', '#040a1c'], wave: 0.7, foam: 0.35, glitter: 0.75, bed: 0, bedCol: '#000000', plankton: 1,
    cloud: { sun: '#8c9cd0', shade: '#1b2550', far: 20, mid: 7, alpha: 0.9, low: 5 },
    haze: [260, 5200], shafts: 0,
    light: { sky: '#7088d8', ground: '#0c1a3c', hemi: 1.15, key: '#c4d0ff', keyI: 1.7, rim: '#a8c0ff', rimI: 1.6 },
    rock: '#6c7494', moss: '#3a5a58' },
  { // the Ancient Deep
    sky: ['#43285e', '#d8543f', '#ffc46e'], glow: '#ffb050', sun: [0.38, 0.085, -1], sunR: 0.055, sunCol: '#ffe9b0', night: 0, cirrus: 1,
    sea: ['#a84a4a', '#260d28'], wave: 1.05, foam: 0.6, glitter: 1, bed: 0, bedCol: '#000000', plankton: 0,
    cloud: { sun: '#ff9a62', shade: '#6a3560', far: 24, mid: 8, alpha: 1, low: 3 },
    haze: [300, 5600], shafts: 0.6,
    light: { sky: '#ffc4a0', ground: '#4a2040', hemi: 1.3, key: '#ffe0c0', keyI: 2.4, rim: '#ff9a50', rimI: 2.4 },
    rock: '#d8a898', moss: '#7a5a40' },
];
