// The light and the weather of each battle: which sky, where the sun stands, how thick the air is, how far a crew can see.
import dayU from '../../../assets/textures/iron/sky.webp?url';
import duskU from '../../../assets/textures/iron/sky_dusk.webp?url';
import dawnU from '../../../assets/textures/iron/sky_dawn.webp?url';
import stormU from '../../../assets/textures/iron/sky_storm.webp?url';
import nightU from '../../../assets/textures/iron/sky_night.webp?url';

export interface Mood {
  sky: string;
  /** where the sun stands in the picture (a fraction of its width), and how bright the picture is shown */
  skySun: number; gain: number;
  /** towards the sun (or the moon), its colour and strength; the glare drawn round it */
  sun: [number, number, number]; sunC: number; sunI: number; glare: number;
  hemi: [number, number, number]; env: number;
  haze: number; fog: number;
  /** 0..1: rain falling, and how wet the ground is */
  rain: number; wet: number;
  /** lit windows */
  lamps: number;
  /** how far a gunner can make out a tank, metres */
  sight: number;
}
export type MoodId = 'day' | 'morning' | 'noon' | 'overcast' | 'dusk' | 'mist' | 'night' | 'evening' | 'storm' | 'last';
const DAY: Mood = { sky: dayU, skySun: 0.498, gain: 1, sun: [450, 620, -640], sunC: 0xffe2b8, sunI: 3.5, glare: 1, hemi: [0xa8c4e8, 0x4a4234, 0.5], env: 0.72, haze: 0xb4bdc2, fog: 0.00075, rain: 0, wet: 0, lamps: 0, sight: 900 };
export const MOODS: Record<MoodId, Mood> = {
  day: DAY,
  morning: { ...DAY, sky: dawnU, skySun: 0.4995, gain: 1.15, sun: [820, 330, -420], sunC: 0xffd9a6, sunI: 3.1, hemi: [0xb8cce0, 0x5a4a34, 0.5], env: 0.85, haze: 0xc2bfb6, fog: 0.00085 },
  noon: { ...DAY, sun: [260, 900, -340], sunC: 0xfff4e0, sunI: 3.3, haze: 0xb0c0cc, fog: 0.0006 },
  overcast: { ...DAY, sky: stormU, gain: 0.95, sun: [300, 850, 350], sunC: 0xe8ecf0, sunI: 1.25, glare: 0, hemi: [0xd0d8e0, 0x5a5444, 0.9], env: 0.9, haze: 0xa9b0b4, fog: 0.00105, rain: 0.35, wet: 0.6, sight: 700 },
  dusk: { ...DAY, sky: duskU, skySun: 0.4995, gain: 1.1, sun: [880, 230, 420], sunC: 0xffb070, sunI: 3.2, glare: 1.3, hemi: [0x9ab0d4, 0x5a4030, 0.5], env: 0.75, haze: 0xb89a88, fog: 0.0009, lamps: 0.5, sight: 850 },
  mist: { ...DAY, sky: dawnU, skySun: 0.4995, gain: 1.05, sun: [900, 240, -260], sunC: 0xffe2bc, sunI: 1.9, glare: 0.5, hemi: [0xd4dade, 0x6a6050, 0.8], env: 0.85, haze: 0xc6c4ba, fog: 0.0031, wet: 0.35, sight: 330 },
  night: { ...DAY, sky: nightU, skySun: 0.7, gain: 0.55, sun: [-420, 700, 520], sunC: 0x8fb0ee, sunI: 0.85, glare: 0.15, hemi: [0x4a68a0, 0x20242c, 0.4], env: 0.5, haze: 0x141d2c, fog: 0.0013, lamps: 1.6, sight: 260 },
  evening: { ...DAY, sky: duskU, skySun: 0.4995, gain: 1, sun: [-840, 330, -380], sunC: 0xffc48a, sunI: 3, glare: 1.1, hemi: [0xa8bcdc, 0x5a4632, 0.5], env: 0.8, haze: 0xb0a49c, fog: 0.0008, lamps: 0.3 },
  storm: { ...DAY, sky: stormU, gain: 0.55, sun: [-300, 880, 300], sunC: 0xbccad8, sunI: 0.95, glare: 0, hemi: [0x9aa8b8, 0x44443c, 0.75], env: 0.6, haze: 0x6c777e, fog: 0.0016, rain: 1, wet: 1, lamps: 1, sight: 520 },
  last: { ...DAY, sky: duskU, skySun: 0.4995, gain: 0.8, sun: [560, 130, -830], sunC: 0xff8a4e, sunI: 2.9, glare: 1.6, hemi: [0x8494c0, 0x4a3428, 0.5], env: 0.6, haze: 0x9a7468, fog: 0.00115, lamps: 1.1, wet: 0.35, sight: 800 },
};
