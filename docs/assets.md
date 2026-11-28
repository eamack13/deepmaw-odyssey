# Third-party assets log

Every external asset used in the game is listed here, with its source, creator, licence, verification date, what was
changed and where it is used. **Only CC0 assets are allowed** (see `docs/asset-plan.md`). The Lighthouse is always
bespoke: no third-party asset is used on it.

## In the game

Licences were checked on each live page on 2026-11-28 (ambientCG: "All assets are released under the Creative Commons
CC0 license, making them free to use without attribution"; Kenney: "Download this package (75 assets) for free, CC0
licensed!", and the pack's own `License.txt`: "License: (Creative Commons Zero, CC0)"). Downloads went to a scratch
folder outside the repository; only the processed files below were committed.

### Textures (`src/assets/textures/`) — ambientCG, CC0 1.0

| Shipped file | Source asset (live page) | Creator | What was changed | Size | Used for |
|---|---|---|---|---|---|
| `plaza-cobble_color.jpg` | Paving Stones 046 — https://ambientcg.com/view?id=PavingStones046 | ambientCG (Lennart Demes) | 1K → 512 px; desaturated and gradient-mapped to the Nexus stone ramp (`#0d0a14 → #1e1a2a → #3a3446 → #6a6470`); JPEG q80 | 48 KB | the Lighthouse Plaza floor |
| `plaza-cobble_normal.jpg` | same (NormalGL map) | ambientCG | 1K → 512 px, q82 | 79 KB | " |
| `plaza-cobble_rough.jpg` | same (Roughness map) | ambientCG | 1K → 256 px, greyscale, q75 | 13 KB | " (wet sheen variation) |
| `alley-cobble_color.jpg` | Paving Stones 151 — https://ambientcg.com/view?id=PavingStones151 | ambientCG | 512 px; gradient-mapped to a darker stone ramp (`#0d0a14 → #1e1a2a → #4a4456`) | 59 KB | Lantern Lane, the niche, Lantern Court |
| `alley-cobble_normal.jpg` | same (NormalGL) | ambientCG | 512 px | 54 KB | " |
| `wet-planks_color.jpg` | Planks 037 A — https://ambientcg.com/view?id=Planks037A | ambientCG | 512 px; gradient-mapped to wet violet-brown (`#0d0a14 → #241a20 → #3e2e30 → #5e4c48`) | 38 KB | the stilt walkway, plank bridge, porch roof, awning, the Well's frame |
| `wet-planks_normal.jpg` | same (NormalGL) | ambientCG | 512 px | 23 KB | " |
| `patina-metal_color.jpg` | Metal 063 — https://ambientcg.com/view?id=Metal063 | ambientCG | 256 px; gradient-mapped to verdigris (`#0d0a14 → #1f2a2a → #3a5a54 → #4f8a7d`) | 13 KB | balcony railings |
| `patina-metal_normal.jpg` | same (NormalGL) | ambientCG | 256 px | 1 KB | " |

### Models (`src/assets/models/castle/`) — Kenney Castle Kit 2.0, CC0 1.0

Source: https://kenney.nl/assets/castle-kit (Kenney, www.kenney.nl). Geometry is used unchanged (GLB); the pack's shared
`colormap.png` was replaced by **`src/assets/textures/castle-colormap.png`**: every swatch recoloured by hue family into
the Nexus palette (sandstone and greys → slate stone ramp; browns → wet wood; reds → mourning wine `#5a1f2a`; blues
and lilacs → violet slate; greens → verdigris; yellows → candle amber), 64-colour PNG, 3 KB.

| Piece | Size | Used for (all recoloured) |
|---|---|---|
| `tower-square-arch.glb` | 30 KB | the arch over the mouth of Lantern Lane |
| `wall-doorway.glb` | 38 KB | the ruined doorway into Lantern Court |
| `wall.glb`, `wall-half.glb` | 17 + 12 KB | the low crenellated harbour parapet on the south quay |
| `wall-pillar.glb` | 18 KB | parapet end posts; the Iron Gate's pillars (rust-tinted) |
| `metal-gate.glb` | 23 KB | the half-open gate at the hidden niche; the walkway gate; the Iron Gate (scaled up, rust-tinted) |
| `rocks-large.glb` | 16 KB | tumbled rocks at the island's waterline |
| `flag-banner-long.glb` | 7 KB | mourning banners on the terrace and in Lantern Court (tinted wine red) |

**Budget:** 515 KB of asset files (≈ 690 KB once inlined into the single-file build), well under the 3 MB limit for the
first area.

## Considered, not used

| Host | Status (2026-11-28) | Notes |
|---|---|---|
| quaternius.com | pages reachable; packs download through itch.io's script-driven flow | skipped, as agreed: not needed for this slice |
| poly.pizza | Cloudflare bot check (site-side, not our network) | skipped; it was only a Lighthouse reference, and the Lighthouse stays bespoke |
| opengameart.org | reachable | licences vary per item; nothing needed yet |

## Rules for adding an asset (for any future session)

1. Open the live page and confirm the licence string says CC0. Record the date.
2. Download into a scratch folder, never straight into the repository. Keep only the maps we use (colour and normal),
   resized to 512 px or less.
3. Recolour to the world palette (desaturate, then tint toward the art-direction colours), so no asset keeps its stock look.
4. Commit the processed files under `src/assets/textures/` or `src/assets/models/` and add a row to the tables above.
5. Keep the first area's total under 3 MB.
6. Never use a third-party asset on the Lighthouse.

The processing used for this batch (resize, gradient-map, colormap recolour) is a short Pillow script; its rules are
the ramps listed above, so it can be redone by hand for new assets.
