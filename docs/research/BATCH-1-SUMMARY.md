# Batch 1 summary: the top rules and the ranked changes (2026-11-29)

Five topics, each researched per `docs/research-protocol.md` with full sources (blocked ones listed in each file):
`onboarding-ui.md`, `game-feel.md`, `threejs-art-performance.md`, `hub-design.md`, `story-dialogue-romance.md`.

## The ten rules that matter most
1. **Control within 5 s; prompts ≤ 8 words, never pausing; hints adapt and retire** (PvZ, Automaton's dropout data).
2. **Remove the permanent controls bar**; put controls in a Help panel and contextual prompts.
3. **Every action = animation + effect + sound**, input-to-response ≤ 100 ms (Aztez, Mick West).
4. **Hit-stop and shake only for heavy impacts**, with a shake slider; none in the Nexus (Aztez, Monster Hunter Wilds backlash).
5. **Budgets**: ≤ 250 draw calls, ≤ 600 k triangles, ≤ 6 point lights, no runtime light creation (three.js manual, Discover three.js).
6. **The Lighthouse visible from every main path; three district landmarks visible from the fountain; light leads the main path** (Disney weenies, Team Cherry).
7. **Every door honest; every district has a sound landmark, people, a place to sit** (Rogers, Disneyland's hidden-entrance failures).
8. **Densify, don't grow** (Team Cherry cut their biggest area).
9. **Romance needs the partner's choice; "no" is valid; lines ≤ 140 characters; banned clichés** (romance roundtable, Gaider, dialogue don'ts).
10. **The world reacts to what just happened** (Hades).

## Ranked changes (implemented in this order)
1. Nexus: remove the permanent controls bar; contextual hint system with retirement; Help panel. *(onboarding)*
2. Nexus: pre-create all point lights (no runtime light creation); measure draw calls/triangles at 3 viewpoints and add the budget check. *(performance)*
3. Diver: footstep sounds, landing dip and dust; locomotion speed matched to ground speed. *(feel)*
4. Nexus: lamps along main paths, dimmer side paths; district ambience (Market murmur, Harbour creak/bell, Archive clock). *(hub)*
5. Nexus: honest doors: board up the non-enterable ones, light the enterable ones. *(hub, overhaul §2.3)*
6. Dialogue: unit tests for line length, banned phrases, idle repetition; voice sheets in story.md; fix offenders. *(story)*
7. Nexus: barks for the Market and the Harbour. *(story)*
8. Settings: shake and flash slider (used by Iron Tide and TD). *(feel)*

Research that changed earlier plans: rule 8 (densify, don't grow) replaces the plan to add more districts; the Nexus
gets interiors and people before any new streets (decisions.md).
