# Asset plan (first 3D Nexus area) — no downloads yet

Written 2026-11-28 after testing this Claude Code session's real network access. **Nothing has been downloaded and
the game has not been changed.**

## 1. Can this session reach the asset sites?

| Site | Command-line access (curl, in this container) | Read-only page fetch (web fetcher) |
|---|---|---|
| Kenney — kenney.nl | **No.** The proxy refuses the connection (HTTP 403, host not allowed) | **No.** DNS lookup fails (host not in the allowed domains) |
| Quaternius — quaternius.com | **No** (403) | **No** |
| ambientCG — ambientcg.com (site and API) | **No** (403) | **No** |
| Poly Pizza — poly.pizza | **No** (403) | **No** |
| OpenGameArt — opengameart.org | **No** (403) | **No** |

Reachable for comparison: registry.npmjs.org (200), raw.githubusercontent.com (200), github.com (git only).

## 2. Can files be downloaded straight into the repository?

**Not from any of the five sites above.** The session's network policy blocks them. To allow them, open the cloud
environment's settings (the environment menu in the session's title bar → Edit → Network access) and add these hosts
under **Allowed domains** (keep "Allow package managers" ticked):
- `kenney.nl`
- `quaternius.com`
- `ambientcg.com`
- `poly.pizza`
- `opengameart.org`
- each site's download/CDN host, which must be confirmed on the first attempt (ambientCG and Poly Pizza serve files from separate hosts)

Docs: https://code.claude.com/docs/en/cloud-environments#network-access

## 3. Proposed CC0-only list for the first 3D Nexus area

**Honesty note:** because no page could be read, the specific names below come from general knowledge of these
libraries and are **unverified**. The creator and licence columns describe each site's usual policy. Exact asset IDs,
file sizes and polycounts are blank or estimated where they could not be confirmed. Every row must be checked on the
live page before anything is downloaded, and anything that is not CC0 is dropped.

| # | Need | Proposed source (search URL) | Creator | Licence (site policy) | Approx. size | Intended use |
|---|---|---|---|---|---|---|
| 1 | Wet, dark cobblestone / paving | ambientCG search: https://ambientcg.com/list?q=cobblestone (also `paving stones`) — pick a dark, irregular cobble set | ambientCG (Lennart Demes) | CC0 (all ambientCG assets) | 1K-JPG zip ≈ 3–8 MB (estimate); we keep only colour and normal at 512–1024 px ≈ 0.3–0.8 MB | The plaza around the Lighthouse. Wetness is faked in-engine (darker albedo, higher gloss, puddle decals), not baked into the texture |
| 2 | Weathered, salt-stained wood | ambientCG search: https://ambientcg.com/list?q=planks (also `wood siding`) | ambientCG | CC0 | as above | Piers, the Market stall, the Studio's shutters, boardwalks |
| 3 | Oxidised metal / brass patina | ambientCG search: https://ambientcg.com/list?q=patina (also `corroded metal`, `copper`) | ambientCG | CC0 | as above | The Lighthouse lantern cage, railings, lamp posts, the Diver's helmet rim |
| 4 | Gothic / coastal building pieces | Kenney Castle Kit — https://kenney.nl/assets/castle-kit (unverified URL) | Kenney | CC0 (Kenney's stated policy for its game assets) | kit zip ≈ 5–15 MB (estimate); we would ship 5–10 pieces as one GLB < 1 MB | Arches, towers, wall segments to kit-bash the Studio and the Tide Gate |
| 5 | Medieval town buildings | Quaternius medieval village / town pack — https://quaternius.com/ (exact pack name and URL to confirm) | Quaternius | CC0 (Quaternius' stated policy) | pack ≈ 10–50 MB (estimate); ship < 2 MB | Facades for the far ring of houses (re-materialised in our palette) |
| 6 | Lighthouse model (reference or base) | Poly Pizza search: https://poly.pizza/search/lighthouse | varies per model | **check each model** (CC0 or CC-BY) | usually < 1 MB | Reference only, or a base mesh if CC0. Our Lighthouse is the game's landmark and should be modelled bespoke |
| 7 | Street lantern / lamp post | Poly Pizza https://poly.pizza/search/lantern or OpenGameArt https://opengameart.org/art-search?keys=lamp+post | varies | **check each** (OpenGameArt mixes CC0, CC-BY, GPL) | < 1 MB | The promenade lamp posts that relight with each lamp |

Budget: the whole first area should add **under 3 MB** to `play/DeepmawOdyssey.html`, which inlines everything as base64,
so 1 MB of files becomes about 1.33 MB.

## 4. What to avoid

- **Anything not explicitly CC0:** CC-BY (needs attribution plumbing), CC-BY-SA, GPL and "free for personal use" assets.
  This rules out many Poly Pizza and OpenGameArt items. Check the licence per model, not per site.
- **2K/4K and full PBR sets** (displacement, AO, roughness at high resolution). Too heavy for a single double-clickable
  file and for a MacBook's integrated GPU. 512–1024 px colour plus normal is the ceiling.
- **Photoreal scans** (most of Poly Haven's and ambientCG's scanned models). They clash with the stylised low-poly direction.
- **Cartoon or bright kits used as-is** (Kenney's colour palettes, Quaternius' default materials). Use their *geometry*
  only, and re-colour to `docs/art-direction.md` palettes.
- **Packs with recognisable IP** or anything that imitates a specific game's look. None of the above should, but
  check fan-made packs on OpenGameArt in particular.
- **Huge packs where we need two pieces.** Extract the few meshes needed into one optimised GLB; never commit whole archives.
- **Assets with unclear provenance** (re-uploads, "ripped" models, no stated licence).

## 5. Fallback if hosts stay blocked

Everything can be authored in code: low-poly geometry built procedurally in Three.js, plus small canvas-generated
textures (cobbles, planks, patina) baked once at load. That keeps the single-file build tiny and the art fully original.
It is the current approach and remains the default until the hosts are allowed and each asset is verified.
