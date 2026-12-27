# Three.js art direction and laptop performance (Batch 1, topic 3)

Method: `docs/research-protocol.md`; pages fetched in full (2026-11-29). threejs.org's manual pages 404 at their old
URLs and discoverthreejs.com / 80.lv / blog.habrador.com are refused by the proxy, so their **Internet Archive copies**
were read instead (noted per row).

## Question tree
**Root:** how does a browser game look great and still run smoothly on an ordinary laptop?
1. What costs the most in three.js: draw calls, triangles, lights, shadows, overdraw, post-processing?
2. When to instance, when to merge, when to batch; what does merging cost?
3. Lights and shadows: how many, which kinds, how often to update?
4. Textures: sizes, formats, memory, colour space.
5. Anti-aliasing and post-processing: what do they really cost?
6. How do stylised games keep a consistent look from mixed sources?
7. `[NEW]` How much detail (clutter) helps, and when does it hurt play? (Fortnite's "nothing smaller than a mailbox")
8. `[NEW]` How do we measure: CPU- vs GPU-bound?

## Research log

| # | Query or lead | Why | Source (URL) | Tier | Key takeaway (own words) | New questions |
|---|---|---|---|---|---|---|
| 1 | Protocol: three.js manual "optimize lots of objects" | named | https://web.archive.org/web/2023/https://threejs.org/manual/en/optimize-lots-of-objects.html (live URL 404s) | 1 (official manual) | Every mesh is at least one draw request; 19 000 boxes as meshes crawl, merged into one geometry they fly; per-box colour survives merging via vertex colours; extra scene-graph helper nodes cost updates; merged things can no longer move separately | Culling cost of merging? → #3 |
| 2 | Protocol: three.js tips | named | threejs.org/manual/en/tips.html | — | **Blocked** (404, no archive fetched) | — |
| 3 | Wide pass: forum thread on optimisation methods | where maintainers answer | https://discourse.threejs.org/t/how-to-optimize-objects-in-three-js-methods-of-optimization/2242 (JSON view) | 1 (Mugen87, a three.js maintainer; Don McCurdy) | Reduce draw calls and material/geometry complexity: merge, instance, cheaper materials (Basic/Lambert), LOD; a user's experience: reusing geometry saves memory but not draw calls; merging works "extremely well" | — |
| 4 | Lead from #3: Discover three.js tips | the forum and search both point to it | https://web.archive.org/web/2025/https://discoverthreejs.com/tips-and-tricks/ (live host refused) | 1 (Lewy Blue, three.js contributor, author of the book) | Direct lights are slow, use few; never add/remove lights (recompiles shaders), toggle visibility/intensity; update shadow maps only when needed; point-light shadows render 6×; Lambert ≈ Phong for matte at lower cost; textures power-of-two and as small as possible (memory is by dimensions, not file size); thin parallel geometry (fences, blinds) aliases badly; MSAA is cheap, FXAA/SMAA passes cost more *and* look worse (contradicts common advice); every post pass re-renders the scene, combine passes; `matrixAutoUpdate = false` for static things; test CPU- vs GPU-bound with `overrideMaterial`; cap pixel ratio at 2 | Our fences are thin parallel geometry! |
| 5 | Protocol: Sea of Thieves art talk | named | https://gdcvault.com/play/1025015/Visual-Adventures-on-Sea-of | 1 (abstract only) | **Partial:** the talk is video; the page gives only the thesis: "a few simple rules" permeating every asset | What were the rules? → #6 |
| 6 | Lead from #5: a written summary of the SoT and Fortnite art talks | 2 hops | https://web.archive.org/web/2024/https://blog.habrador.com/2018/08/stylized-graphics-fortnite-sea-of-thieves.html | 2 | SoT: simplify structures, paint textures rather than use photos, use the light to set mood, everything looks used (wear, repairs). Fortnite: hand-painting beat filtering photos ("too noisy"), remove parallel lines (deform shapes), still use normal/specular maps, add wear; **nothing smaller than a mailbox** in play spaces (non-colliding grass is fine) | Our photo-derived textures? |
| 7 | 80.lv write-up of the SoT talk | second account of #5 | https://web.archive.org/web/2024/https://80.lv/articles/gdc18-visual-adventures-on-sea-of-thieves | 2 | **Partial:** an intro and the embedded video only | — |
| 8 | Game Developer page for the SoT talk | another account | https://www.gamedeveloper.com/art/video-how-rare-crafted-the-look-and-feel-of-i-sea-of-thieves-i- | 2 | **Partial:** video link and summary only | — |
| 9 | Don McCurdy, web texture formats (KTX2) | branch Q4 | donmccurdy.com | — | **Blocked** (connection failed) | — |

## Notes: what the sources say vs our interpretation
- **Draw calls dominate before triangles** (#1, #3). *Ours:* our districts already merge Quaternius modules per
  material (decision 86); the plaza core still uses many separate kit3d meshes → merge the static ones.
- **Lights are expensive** (#4). *Ours:* the Nexus has ~10 point lights plus lamp-post lights (created as lamps kindle).
  Every PointLight costs every lit fragment. Cap at 6 active point lights; use emissive + glow sprites for the rest.
- **Adding lights recompiles shaders** (#4). *Ours:* `setLamps` adds PointLights at runtime when lamps kindle →
  that causes a hitch. Pre-create them at intensity 0.
- **Shadows** (#4): one directional shadow, updated only when needed. *Ours:* the moon's 2048 map updates every frame;
  the Nexus is static except people → `shadowMap.autoUpdate = false` and update when something moves near?
  (Characters cast shadows, so keep per-frame but consider 1024 on Low/Medium.)
- **Thin parallel geometry aliases** (#4). *Ours:* the iron railings will shimmer; keep MSAA on (cheap) and use the
  texture-based fence on Low.
- **Stylised consistency** (#6): one set of simple rules applied to every asset; wear and repair everywhere; light sets
  mood. *Tension:* the owner asked for CC0 realistic textures; SoT/Fortnite say photos read as noise unless simplified.
  Our recolour/grade pipeline is the middle road: every texture goes through one palette grade.
- **Clutter vs flow** (#6, Fortnite): small props snag movement. *Tension with* the owner's "dense, lived-in" request.
  Resolution: dense dressing against walls (non-colliding or with smooth collision), never in paths (already our
  nexus-layout rule 5).

## 1. Principles
1. Measure first: `renderer.info.render.calls`/`triangles`, and CPU- vs GPU-bound via `overrideMaterial`. (#4)
2. Draw calls are the first budget: merge static, instance repeats. (#1, #3)
3. Few dynamic lights; never add/remove at runtime. (#4)
4. One shadow-casting light; smallest map that looks right; update only when needed. (#4)
5. MSAA over post-AA; minimal post passes. (#4)
6. Textures small and power-of-two; memory is by size. (#4)
7. One art rulebook applied to every asset: palette, wear, simplified shapes, light as mood. (#6)
8. Keep play spaces clear of small colliders. (#6)

## 2. What great games do
- Sea of Thieves: a handful of visual rules applied everywhere; used, repaired props.
- Fortnite: hand-painted textures; no parallel lines; nothing smaller than a mailbox in the play space.
- Three.js manual: 19 000 boxes → one merged geometry with vertex colours.

## 3. Failure modes and complaints
- Thousands of meshes = thousands of draw calls ("roars" on a Mac in the forum thread). (#3)
- Runtime light changes cause shader recompiles (hitches). (#4)
- Photo textures that read as noise next to stylised models. (#6)
- Post-processing AA that costs more and looks worse than MSAA. (#4)

## 4. Our rules (testable)
1. **Budgets per world at Medium quality:** ≤ 250 draw calls, ≤ 600 k triangles, ≤ 6 active point lights, 1 shadow
   map ≤ 2048 (1024 on Low). An e2e check reads `renderer.info` at three fixed viewpoints and fails over budget.
2. **No runtime light creation**: lights are created at build time (intensity 0 when off).
3. **Static props merged per material** (`mergeKit`) or instanced; no world has more than 40 separately drawn props
   in view.
4. **Pixel ratio capped at 2** (1.5 on Low); MSAA on; no post AA.
5. **Textures ≤ 1024 px** for tiling surfaces, ≤ 512 for props; power of two.
6. **Art rulebook** (art-direction.md): every third-party texture is graded to the world palette; every prop shows wear
   or repair; no untouched stock asset.
7. **Play spaces**: props that collide stay within 1 m of a wall; paths stay clear.
8. **Quality tiers** Low/Medium/High change: shadow map size, point-light count, rain density, pixel ratio.

## 5. Apply next
- Measure the Nexus now (`renderer.info`) at the plaza, Studio Row and the Market; record in progress.md.
- Pre-create the lamp-post PointLights at build (intensity 0) instead of adding them in `setLamps`.
- Merge the plaza core's static kit3d meshes (houses, walls) per material.
- Add the budget check to the e2e suite.

## 6. Open questions
- Real frame time on a MacBook Air (integrated GPU)? Needs the owner's machine; SwiftShader numbers aren't comparable.
- Is KTX2/Basis worth it for our ~10 MB of textures? (Source #9 blocked; test by converting one set.)

## Self-audit
- [x] 4–6 full sources, 2+ Tier 1: #1 (manual), #3 (maintainers), #4 (contributor), #6 (summary of two Tier 1 talks).
- [x] Leads: #3→#4, #5→#6 (→ Fortnite's talk, 3 hops), #1→#3.
- [x] Disagreement: MSAA vs post-AA (#4 vs common advice); photo vs painted textures (#6 vs the owner's CC0-realism brief); clutter vs flow.
- [~] Player complaints: only developer complaints (#3) — players' laptop-performance complaints weren't found in a readable source. Open.
- [x] Rules testable (budgets, counts).
- [x] Blocked/partial noted (#2, #5, #7, #8, #9).
- [x] Saturation: #3's maintainer advice was a subset of #4.
