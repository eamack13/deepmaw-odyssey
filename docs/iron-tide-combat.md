# Iron Tide: make the tanks, guns, scope, planes, bombs and deaths feel like a real tank and air combat game

This is part of the Iron Tide work that is already first in the order (owner feedback #6). Finish and commit whatever you are in the middle of, then do this. Save it as `docs/iron-tide-combat.md`, link it from `docs/progress.md`, and turn every section into checklist items there. Don't stop to ask me for approval. Record choices in `docs/decisions.md`.

**The target:** the weight, clarity and look of War Thunder and World of Tanks, running in our single HTML file on a MacBook with a trackpad. Match how those games *feel*. Don't copy their models, maps, sounds, names or interface art.

**The owner's two biggest complaints are the graphics and the enemy AI.** Sections 11 and 12 matter as much as everything else put together. A battle that drives and shoots perfectly but looks cheap, or has stupid enemies, is not finished.

**These still hold:**
- Tank damage has no random roll: the same shot gives the same result.
- No single hit takes more than 35% of the Maus or 40% of my plane.
- The scope is optional. There are two shell types only. No insignia.
- Calm mode is respected. Trackpad and keyboard are always enough.
- Stay on three.js with WebGL. Don't switch engines or move to WebGPU.
- Keep what already works: fixed 1/60 s steps with interpolation, destructible houses, moving track links, crushed grass, missile warnings, hit direction marks.

Everything in section 1 was measured by running this repo's own code (main, 30 December). Line numbers may have moved, so confirm each bug with a failing test first, then fix it.

---

## 1. Fix these first: confirmed bugs

These explain most of why the game feels wrong. No amount of polish will hide them.

| # | Bug | What was measured | Where |
|---|---|---|---|
| 1 | **The gun misses whenever the tank is on a slope and the turret isn't facing forward.** `aimAt` subtracts the hull's *forward* pitch whatever way the turret points, and ignores roll completely | Target 800 m away: hull rolled 5°, shooting sideways: 69 m too high. Rolled 10°: 139 m too high. Nose up 5°, shooting backward: 140 m too low. It affects the scope, third person and every enemy tank | `battle.ts` `aimAt` |
| 2 | **The scope doesn't show where the gun points.** The view turns instantly and the turret follows at 0.55 rad/s, but only third person draws the gun ring. In the scope you fire at something the barrel hasn't reached yet | No gun marker in `scopeHud` | `view.ts` |
| 3 | **A 60-tonne tank stops dead.** The parking brake deletes all forward speed the instant you let go of W | 10.4 m/s to 0 in one frame, over 3 cm | `physics.ts` `drive` |
| 4 | **The plane flies on rails.** Above about 90 m/s its velocity snaps to the nose every step | Nose turned 30° away: 1° of slip left after a single 1/60 s step | `plane.ts` `step`, `align` |
| 5 | **Turning costs no energy,** so there is no dogfighting | A 10 s banked turn: 106.5 m/s in, 106.5 m/s out. A raw full pull reaches 14.5 g | same |
| 6 | **The bomb marker is wrong.** The predictor uses drag 0.004, the real bomb uses 0.01 | Marker is 12 m long from 300 m up, 30 m from 800 m, 68 m from 1,500 m | `bombImpact` and `stepShells` |
| 7 | **The lead circle is wrong.** It ignores bullet drag | Bullets pass 3 m from a crossing plane at 400 m, 6 m at 600 m, 12 m at 800 m. The hit radius is 4 m | `leadPoint` |
| 8 | **The hitbox is one box that doesn't match the tank.** It floats 0.75 m off the ground, so low shots at the tracks pass under it. It is as long as the hull but reaches 0.75 m above the deck, so shells hit thin air over the engine. It covers only the lower half of the Maus's turret, and there is no turret armour at all | Maus: box 0.75–2.85 m, deck 2.1 m, turret roof about 3.5 m | `physics.ts`, `hitTank` |
| 9 | **Blast is measured from the tank's centre,** goes through walls, and ignores armour. A near miss at the nose of a 10 m tank does almost nothing. HE and bombs that hit directly are counted twice (hit, then splash) | Read in code | `explode`, `stepShells` |
| 10 | **Homing missiles can turn at about 54 g** with no loss of speed, so flying well can't beat one | 2.2 rad/s at 240 m/s | `steerMissile` |
| 11 | **Planes vanish the instant they die,** and I'm teleported to the Maus. No smoke, no fall, no crash | Read in code | `planeDown`, `sync` |
| 12 | **The scope zooms far too much** | ×5, then about ×14, then about ×23 | `scope.ts` |

**Do not "fix" 1, 6 or 7 with fudge factors.** They exist because the same physics was written several times. Fix that at the root (section 2).

---

## 2. One source of truth for everything that flies

Create `war/ballistics.ts`: pure functions, no drawing, fully tested. Shells, bullets, flak, bombs, the scope marks, the gun ring, the bomb marker, the lead circle and enemy aiming must **all** call it. Nothing else may integrate a projectile or hold its own copy of gravity or drag.

These versions were tested: elevation lands within 1 mm out to 1,800 m with height differences, and lead passes within 0.5 m of a crossing plane from 200 to 1,000 m.

```ts
export const G = 9.82, H = 1 / 120;
/** The only place a projectile moves. */
export function stepBallistic(p: THREE.Vector3, v: THREE.Vector3, drag: number, h = H) {
  v.y -= G * h; v.multiplyScalar(1 - drag * h); p.addScaledVector(v, h);
}
/** Height and time of flight when a shell has gone R metres. */
export function heightAtRange(R: number, elev: number, speed: number, drag: number) {
  let x = 0, y = 0, vx = speed * Math.cos(elev), vy = speed * Math.sin(elev), t = 0;
  while (t < 20) {
    vy -= G * H; vx *= 1 - drag * H; vy *= 1 - drag * H;
    const nx = x + vx * H, ny = y + vy * H;
    if (nx >= R) { const k = (R - x) / (nx - x); return { y: y + (ny - y) * k, t: t + H * k }; }
    x = nx; y = ny; t += H;
  }
  return null;
}
/** Barrel elevation that hits a point R away and dy above: closed form, then corrected against the real flight. */
export function solveElevation(R: number, dy: number, speed: number, drag: number) {
  const d = speed ** 4 - G * (G * R * R + 2 * dy * speed * speed);
  if (d < 0) return null;
  let e = Math.atan((speed * speed - Math.sqrt(d)) / (G * R));
  for (let i = 0; i < 4; i++) { const r = heightAtRange(R, e, speed, drag); if (!r) return null; e += Math.atan2(dy - r.y, R); }
  return e;
}
/** Turret yaw and gun pitch for a WORLD direction, whatever slope the hull is on. This is the fix for bug 1. */
export function gunAngles(dir: THREE.Vector3, hull: THREE.Quaternion) {
  const l = dir.clone().applyQuaternion(hull.clone().invert());
  return { yaw: Math.atan2(l.x, l.z), pitch: Math.atan2(l.y, Math.hypot(l.x, l.z)) };
}
/** Direction to point a gun so it meets a moving target. Pass both velocities in world space, not relative. */
export function intercept(muzzle: THREE.Vector3, shooterVel: THREE.Vector3, target: THREE.Vector3, targetVel: THREE.Vector3, speed: number, drag: number) {
  let t = muzzle.distanceTo(target) / speed; const aim = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let i = 0; i < 6; i++) {
    const f = drag > 1e-6 ? (1 - Math.exp(-drag * t)) / drag : t, fall = drag > 1e-6 ? G * (t - f) / drag : 0.5 * G * t * t;
    aim.copy(target).addScaledVector(targetVel, t).sub(muzzle).addScaledVector(shooterVel, -f); aim.y += fall;
    const L = aim.length(); dir.copy(aim).divideScalar(L);
    const k = drag * L / speed; if (k >= 1) return null;
    t = drag > 1e-6 ? -Math.log(1 - k) / drag : L / speed;
  }
  return { dir, t };
}
```

**How to use them:**
- Build the world-space direction (bearing plus solved elevation), then call `gunAngles`, then clamp to the gun's limits. Never add or subtract hull pitch by hand.
- `solveElevation` is the low arc. Artillery still needs the high arc: start from the `+` root and correct with the opposite sign, or search.
- Give each projectile type one data row: speed, drag, calibre, penetration, damage, blast radius, fuse. Everything reads that row.
- Keep the swept ray from last position to new position for every projectile. That stops fast shells passing through thin things.
- If a slope stops the gun reaching the solution, show **"Gun can't go lower"** or **"Gun can't go higher"**. Limited gun depression makes hills tactical, so keep it, but it must never look like a bug.

---

## 3. Bullet drop, gravity and shells

**How drop should feel.** Drop should be obvious past 400 m and a skill past 800 m. Current shell speeds already give this, so keep them:

| Range | AP (430 m/s) flight, drop | HE (366 m/s) flight, drop |
|---|---|---|
| 400 m | 0.9 s, 4 m | 1.1 s, 6 m |
| 800 m | 1.9 s, 17 m | 2.2 s, 24 m |
| 1,200 m | 2.8 s, 39 m | 3.4 s, 55 m |

- Gravity is 9.82 for everything: shells, bombs, tanks, debris, falling planes. No separate "game gravity".
- **AP:** flat, fast, loses about 12% of its penetration by 1,000 m. **HE:** slower, more drop, no penetration loss, blast does the work.
- **Shell visuals:** a real glowing shell with a tracer streak about 15–25 m long, drawn every frame. Today the tracer is random per step, so it flickers. Fade it with distance, never below 2 pixels wide.
- A shell passing within 15 m of the camera makes a crack, then a whoosh. This one sound sells danger more than any effect.
- **Impacts depend on what was hit:** dirt fountain, dust off stone, splinters off wood, a tall column from water, sparks off armour. Each leaves a mark.

**Accuracy (the aiming circle).** Add a small, honest version of World of Tanks' aim circle:
- The circle is the true limit of where the shell can go. Draw exactly what the simulation uses.
- Fully settled: 0.8 m radius at 800 m for the Maus. It grows with hull speed, hull turning, turret turning and firing, up to about 5 times.
- It shrinks smoothly: `spread = min + (spread - min) * exp(-dt / tau)`, tau 0.7 s for the Maus, 0.4 s for light tanks.
- Stopping to aim is always rewarded. Shots within 150 m barely notice it.
- This is the only randomness in a tank shot. It happens before the shell leaves, and the player can see it.

---

## 4. The scope

- **Two marks, always.** The centre of the sight is where I *want* to aim. A second mark shows where the barrel *is*. When they meet, the mark locks on with a soft click and brightens. Use one function for this mark in the scope and in third person.
- **Zoom:** four steps, ×3, ×5, ×7 and ×10, eased over 0.12 s. Scale look speed by the field of view, so a finger movement covers the same distance on screen at every zoom.
- **Drop marks:** built from `solveElevation`, so mark 8 on a target at 800 m always hits. Redraw for the selected shell. Hide marks that sit closer than 14 pixels.
- **Range finder:** press **E** to measure. It takes 0.6 s, then the number holds, the matching drop mark lights up, and pressing **E** again sets the sight to that range (the centre now hits at that distance). Show "SIGHT 800 m" while set. Third person keeps aiming the arc for me, so new players never need this.
- **Will it go through?** The mark shows green and full, amber and half, or red and empty, from the same `shotResult()` that decides damage (section 5). Shape as well as colour.
- **Entering the scope** keeps the exact point I was aiming at, on any slope. Leaving it does too. No jump of more than 1 pixel at the target.
- **Where the eye sits:** at the gun sight on the turret. Include that offset in the maths, or shots under 100 m land off-centre. If something is close in front of the muzzle, show "BLOCKED".
- **Look:** glass with a slight dark edge, faint dust and a thin shadow ring that shifts a little with movement. Today everything outside the circle is nearly black and the buttons sit over it, so hide the buttons and mission text in the scope and keep only range, shell, reload and health.
- **Firing in the scope:** the sight kicks up about 0.6° and settles in 0.35 s, muzzle smoke blows across the glass and clears in under 0.8 s, and I can always follow my own shell to where it lands.

**Tests:** 200 random hull tilts (up to 20°), bearings and ranges from 100 to 1,500 m. The settled gun lands within 0.5 m of the aim point whenever the solution is inside the gun's limits. Each drop mark is within 0.5 m at its own range.

---

## 5. Armour, penetration and what a hit does

**Shape.** Replace the single box with a small set of convex parts per tank, in the tank's own space, built from the same `SPEC` numbers as the model so they can't drift apart:
- hull: upper front (sloped), lower front, sides, rear, roof
- turret: front, sides, rear, roof, turning with the turret
- gun mantlet, left track, right track

The physics engine can keep a simple box for driving, resized to fit and with no gap at the ground. Shells use a broad check, then these parts. Each plate has a thickness and its real normal, so sloping comes from the shape.

**One pure function,** `shotResult(shell, plate, angle, distance)`, used by damage, the reticle, enemy AI and tests. In this order:
1. Penetration at this distance.
2. If the shell is more than 3 times wider than the plate is thick, it can't bounce.
3. Otherwise AP above 70° from straight-on bounces. HE never bounces.
4. AP turns 5° toward the plate before the thickness is worked out.
5. Effective armour = thickness ÷ cos(angle). Compare with penetration.
6. Return one of: **penetrated, stopped, bounced, broke something**, with a reason in four words or fewer: "Too steep", "Plate too thick", "Hit the tracks".

**After it goes through.** This is the best idea in War Thunder: what matters is what is *inside*. Give each tank five to eight simple internal boxes: crew (3), ammo, engine, fuel, gun breech, turret ring.
- The shell carries on inside with the penetration it has left, and throws a cone of fragments (12 rays, 15° half-angle, 2.5 m long). Seed the pattern from the hit point, so the same shot always does the same thing.
- **Ammo hit:** enemies explode. For the Maus it is a fire I can put out, never an instant death.
- **Engine:** slow, smoking, may burn. **Fuel:** burns. **Breech:** can't fire. **Turret ring:** slow turret. **Tracks:** can't drive, can still turn slowly. **Crew:** slower reload or turret.
- Hit points stay. Internal hits add effects and extra damage. Each effect fixes itself within 6 s or with **R**.
- Player rules win: cap any single hit on the Maus at 35%.

**HE and bombs:**
- Measure from the blast to the *nearest point of the tank's body*, not its centre.
- `damage = full × (1 - distance / radius)²`, then reduced by the thinnest plate facing it. A solid house or hill in between cuts it by 80%.
- Count a direct hit once: contact damage plus blast at zero distance, as one number.

**Hit camera (small, optional).** On my penetrating hits, a small window at the top right shows a see-through version of that tank for 1.5 s: the shell's path, the fragment cone and the parts it broke, lit up. It is how War Thunder teaches people where to aim. Draw it at low resolution and only while it's open. Settings can turn it off.

---

## 6. Driving: heavy, not sluggish

Heavy means the machine takes time to change, but answers my key at once.

- **Coasting.** Replace the parking brake's instant stop. Off the throttle, lose 2.2 m/s every second along the hull. Below 0.25 m/s, lock and hold. Skip `setBrake` until then, or it stops dead again. Tested on this repo's tank: from 10.5 m/s it rolls 21 m in 4.2 s on the flat, 12 m up a 10° slope, 9 m up 18°, then holds with under 0.4 m of creep in 10 s.
- **Braking.** S while moving forward brakes at about 4.5 m/s², then reverses after a 0.2 s pause. Today it takes over 2 seconds to shed even half the speed.
- **Getting going.** Engine note, exhaust puff and a slight nose-lift within 0.1 s of pressing W, though the Maus still takes about 8–10 s to reach top speed.
- **Hull movement.** Nose dips when braking, squats when pulling away, leans out of turns, and rocks once or twice when stopping. Get this from the suspension. Aim for a bounce frequency near 1.2 Hz with a damping ratio of 0.35–0.5.
- **Turning.** Turning on the spot counter-rotates the tracks. Turning at speed costs up to 25% of it and throws mud from the outside track.
- **Ground matters.** Road 100% speed, grass 90%, mud 65%, shallow water 50%. Change the sound and dust to match.
- **Slopes.** Full climb to about 25°, slowing toward 35°, sliding beyond it. No sideways sliding on gentle hills.
- **Crushing things.** Fences and small trees slow it by 3–8%, big trees by 20% with a jolt. Walls crumble when the Maus pushes through them.
- **Ramming.** Damage from speed and mass difference. The Maus should shove light tanks aside.
- **Physics on the ground:** wheels and tracks must touch the drawn ground within 5 cm. The heightfield and `heightAt` split each square differently and disagree by up to 1.7 m in the worst spot, so make them use the same triangles.

---

## 7. Flying

**Replace the "velocity snaps to the nose" model.** The wing makes lift from its angle to the air. Lift bends the path, and pulling hard costs speed. A helper sits between my keys and the plane so it never stalls by surprise. War Thunder does exactly this: the pointer says where to go, and its instructor flies the plane there without passing the wing's limit.

These numbers were tested in a full version, including 200 minutes of random stick input with no blow-ups. This is the same maths in shorthand (`axis` is a direction in the plane's own frame), so write it out properly:

```ts
export const AIR = { kL: 0.0054, slope: 5.4, clMax: 1.4, drag0: 0.0004, induced: 0.11, thrustMax: 6.5, power: 480, rollRate: 1.7, gMax: 4.5 };
// state: pos, vel, q, w (pitch, yaw, roll rates). Input: c.g = g asked for, c.roll -1..1, c.throttle 0..1
step(dt, c) {
  const A = AIR, V = Math.max(1, vel.length()), rho = density(pos.y), qd = rho * V * V, aS = A.clMax / A.slope;
  const vb = vel.clone().applyQuaternion(q.clone().invert());
  const alpha = Math.atan2(-vb.y, vb.z), slip = Math.atan2(vb.x, vb.z);
  // lift rises with angle, then falls away past the stall
  const cl = Math.abs(alpha) <= aS ? A.slope * alpha : Math.sign(alpha) * A.clMax * Math.max(0.35, 1 - 2.2 * (Math.abs(alpha) - aS));
  stall = clamp01((Math.abs(alpha) - aS * 0.85) / (aS * 0.3)); // 0..1: drives buffet and warnings
  const lift = A.kL * qd * cl;
  const drag = A.drag0 * qd * (1 + 6 * Math.max(0, (V - 115) / 50) ** 2) + A.kL * qd * A.induced * cl * cl; // the last term is what hard turns cost
  const thrust = c.throttle * Math.min(A.thrustMax, A.power / V) * rho ** 0.8;
  const vd = vel / V, side = axis(1, 0, 0), up = normalize(cross(vd, side)); // lift is square to the airflow, not to the ground
  acc = axis(0, 0, 1) * thrust - vd * drag + up * lift - side * (A.kL * qd * 1.2 * slip); acc.y -= G;
  // the helper: turn "how many g" into a wing angle, and never ask for more than the wing has
  const g = clamp(c.g, -1.5, A.gMax), want = clamp(g * G / (A.kL * qd * A.slope), -0.12, aS * 0.9);
  const pitchRate = (lift - G * up.y) / V + 3.2 * (want - alpha), rollRate = c.roll * A.rollRate * Math.min(1, qd / 3025), yawRate = 2.2 * slip;
  w.pitch += (pitchRate - w.pitch) * (1 - Math.exp(-dt / 0.28));
  w.roll  += (rollRate  - w.roll)  * (1 - Math.exp(-dt / 0.30));
  w.yaw   += (yawRate   - w.yaw)   * (1 - Math.exp(-dt / 0.30));
  rotate q in body space by (-w.pitch, w.yaw, w.roll) * dt; vel += acc * dt; pos += vel * dt;
}
```

| Handling target | Measured with those numbers |
|---|---|
| Top speed, level | 105 m/s (378 km/h) |
| Slowest level flight | about 36–38 m/s |
| Roll to 60° of bank | 0.9 s |
| Steady turn at 70° bank | 14.5° per second, about 25 s a circle |
| Hard turn at 75° bank | 23° per second, but speed falls from 94 to 66 m/s |
| Full loop | 15 s, 95 m/s in, 47 m/s over the top, 88 m/s out |
| Pulling out of a dive | 30°: 85 m. 45°: 180 m. 60°: 290 m |

**That is the whole point of a dogfight:** height is speed, speed is turning, and a hard turn spends it. Tune from these numbers, but keep the trade.

**Controls:**
- **Keys:** left and right ask for a bank angle (up to 70°), and the plane adds the pull to hold the turn. Let go and it levels within 1.5 s. Up and down ask for g. Shift gives free rolls and up to 5.5 g. Keep the easing in `PilotAssist`.
- **Point-to-fly:** still missing, so build it now. A circle marks where I want to go and the plane flies there: roll so lift points at it, then pull. For small corrections (under 5°) use yaw and pitch without rolling. A held key wins at once; pointing resumes 0.5 s after release.
- **Bots fly this same plane** with the same limits. No cheating.

**Feel:**
- Buffet, wind noise and a STALL warning start *before* the stall, from the `stall` value. In a stall the nose drops. Releasing the keys recovers it with 120 m of height or less.
- White streaks off the wingtips above 3 g. Slight tunnel at the screen's edge above 4 g.
- Engine pitch follows throttle and speed. Wind gets louder in a dive.
- Shake above 135 m/s; damage to the wings above 160 m/s.

**Camera:** sits 20 m back, lags a little in turns, widens from 60° to 72° with speed, and rolls with the plane by at most 35%. Holding **C** looks at the marked enemy (a tap still re-centres the view). The sky, horizon and at least three clouds must be visible at any height, because without them I can't feel speed.

**Taking off and landing:** taking off appears 220 m up. Keep that as the quick option, but show the plane launching from a strip behind the Maus in about 3 s, skippable. Landing on the strip refills bombs, missiles and health. Pressing Q still brings me straight back.

---

## 8. Guns, bombs, missiles and flak

**Plane guns:** 820 m/s, about 14 rounds a second, a tracer every fourth round, slight spread. Guns are angled to meet at 350 m. They overheat after 5 s and cool in 3 s. The lead circle comes from `intercept` and shows within 700 m only. The gun cross fills when a burst fired now would hit.

**Bombs:**
- A bomb keeps the plane's full velocity when it drops, then falls in an arc. Nose follows its path. A whistle drops in pitch as it falls.
- The marker calls `stepBallistic` with the bomb's own drag, and checks houses and trees as well as ground. **The marker and the real bomb must agree within 1 m from any height, speed or dive angle.** Test 300 cases.
- When the target is off the bottom of the screen, draw a line from the nose toward the impact point, and a release timer.
- The fuse arms after 1.2 s. Below that height it lands as a dud, with "Too low". This also stops me blowing myself up.
- Choose **one** or **a string of four** 0.25 s apart.
- Diving must be more accurate than level bombing because the fall is shorter. That is the reward for the risk.
- Blast: 16 m lethal, 30 m damage, knocks light tanks over, flattens trees, collapses houses, leaves a crater tanks can drive through.

**Missiles:**
- Real proportional navigation (turn in proportion to how fast the line to the target swings), limited to 22 g.
- Motor burns 2.5 s, then it coasts and slows. Turning costs it speed.
- So there are three ways to live: flares, a hard turn across its path in the last 2 s, or running it out of energy. Flares fail if dropped too early or straight in line.
- The warning says which: "FLARES" then "BREAK LEFT".

**Flak:** bursts explode near the plane's height as black puffs with a thump and shove the plane. Bursts walk toward me on a straight course and scatter when I turn. Keep the 1 s warning.

---

## 9. Destruction and dying

Every death should be a small scene with a cause. Never a pop and a teleport.

**Tanks (chosen by what was hit, not at random):**
- **Ammo:** flames jet from the hatches for 0.5–1 s, then the turret is thrown 5–12 m with real spin, lands, and stays.
- **Fire:** smoke, then flame, crew bail out, burns out over 20 s.
- **Crew or structure:** slumps, gun drops, engine winds down, thin smoke.
- **Hit points gone with no internal hit:** a medium blast with hatches blown.
- Wrecks stay all battle as real cover, blackened, with collision. Smoke columns are visible from the air. Pool them and simplify the oldest beyond 12.

**When the Maus dies:** half speed for 0.6 s, sound drops to a dull ring, the camera pulls back and up, then turns to show who did it. A card says **who, from where, through which plate, and one tip**. Back in the fight in 8 s or less, within 250 m of it.

**Planes come apart:**
- Track health for engine, left wing, right wing, tail and pilot. My plane still can't be killed from full by one hit.
- Engine: smoke, loses power, can glide home. Wing: rolls toward the damage and limits turning. Tail: slow pitch.
- **Death:** controls go, a wing or tail breaks off, and it falls with real physics, burning and trailing smoke, until it crashes and leaves a wreck. For my plane, the camera follows for up to 2.5 s (any key skips), then fades to the Maus. Enemy planes always fall and crash. They never vanish.
- A falling plane that hits something damages it.

**Getting hurt should build:** under 50% health, smoke and rattles. Under 25%, a red edge, alarm and small fires. I should always know how close I am.

---

## 10. Weight, sound and feedback

**Firing the Maus, in order:**
1. 0 ms: a white-hot flash for 2 frames and a light on the ground around it.
2. 0–60 ms: barrel slams back 0.7 m, hull rocks around the *turret's* direction, camera kicks away from the shot, 2-frame freeze.
3. 60–400 ms: smoke rolls out both sides of the muzzle brake, a ring of dust jumps off the ground, grass flattens outward.
4. 0.4–1.2 s: barrel slides home, the hull settles, the shell case clanks.
5. Reload: four audible steps, then a clear "ready" clunk, so I can time shots by ear.

**Every hit has its own look, sound and word:**

| Result | Look | Sound |
|---|---|---|
| Penetrated | bright flash, sparks inward, a hole with a glowing rim | deep metal punch, then a muffled thud inside |
| Bounced | long spark streak along the new path, a bright scrape | rising ping |
| Stopped | flat spray of sparks, a dent | dull clang |
| Track hit | links fly off | chain rattle |
| Kill | sections in 9 | boom, half a second of quiet, then debris |

**Sound rules:**
- Build each gunshot from four layers: click, body, bass, and an echo tail that depends on distance.
- Sound arrives late: distance ÷ 340 for *everything*, not only explosions. Seeing a flash and hearing it two seconds later is half the feeling of scale. Far shots lose their highs.
- Vary pitch by ±6%. Allow about 24 voices, dropping the quietest.
- Tank engine: idle, load and track squeal mixed by throttle and speed. In the scope, muffle outside sound and bring up the inside.

Keep shake as it is (off in the scope and calm mode). Put every strength, time and size here in one data file so it can be tuned quickly.

---

## 11. Enemy AI: rebuild it (top priority)

The owner's words: the AI is stupid. He's right, and it can be measured. I ran the five missions for three minutes each with the bot playing. These numbers cover every AI tank on both sides:

| Problem | Measured now | Cause in the code | Target |
|---|---|---|---|
| Can't move | Crawling or stopped 16–39% of the time they're trying to drive. One jam lasted 47 s | No pathfinding. `ai()` drives straight at the goal, and if a ray is blocked it steers one way until free, then reverses with `steer = 0.7` every time | Under 5%, no jam over 4 s |
| Clumps up | Within 12 m of a teammate 20–77% of the time | Everyone gets the *same point* as a goal, with no spacing | Under 10% |
| Can't shoot | 1,226 shots, 78 direct hits (6%), 40 penetrations (3%) | The slope gun bug, aim error re-rolled every frame so the gun twitches, and firing at armour it can't go through | 35–50% hits at 400 m on a still target, and over half of hits do something |
| Shoots friends | 22 hits on teammates | Nobody checks the line of fire | Under 1 per mission |
| Parks in the open | Goal is cleared within 250 m, so they stop and trade shots | No idea of cover, angles or falling back | Behind cover, hull-down or moving 75% of the time in a fight |
| No memory | Loses you the moment you pass behind a tree | The target is only "nearest one I can see now" | Remembers for 12 s and acts on it |

Record these same numbers before and after. Build in this order, because clever tactics are worthless on a tank that can't drive.

### 11.1 Driving that works
- **Map grid:** 10 m cells over the battlefield, built at load. Each cell has a cost from slope, ground, water, forest, houses, rocks and bridges. Wrecks and rubble update it live. Leave clearance for each tank's width.
- **Path:** A* with the route smoothed to a few long lines. Roads are cheaper, so convoys and columns look natural. Replan every 2–4 s or when blocked, at most two searches a frame across all tanks.
- **Danger is a cost.** Cells the enemy has been seen shooting into cost more, so tanks route around a killing ground.
- **Following it like a driver:** look 12–20 m ahead, slow before sharp turns, turn on the spot only when nearly stopped, and reverse up to 30 m rather than turning the rear to the enemy.
- **Room:** keep 18 m from teammates, more when stopped. Give way to the heavier tank. Column on roads, line abreast in the open.
- **Stuck ladder:** under 0.5 m/s for 1.5 s while driving: back out *away from the thing touched*, mark that cell as blocked, replan. Second time: choose another goal. Never repeat the same move twice.

### 11.2 Seeing, hearing, remembering
- Check three points on the target (hull, turret, gun), not one. Hills, houses and thick forest block sight.
- Notice time depends on distance, movement and firing: about 0.4 s for a moving tank at 200 m, 3 s for a still one in bushes at 700 m. Firing gives you away at once.
- Being hit tells them the direction. A teammate's sighting arrives after 1–2 s.
- When sight is lost, remember the last place, heading and speed. Aim where you should reappear, send someone to look, or give it up after 12 s.
- **They never know anything they haven't seen or been told.** No cheating.

### 11.3 Choosing where to fight
Every 1.5–3 s each tank scores about 24 nearby spots and takes the best. This weighted scoring of positions is how Killzone's enemies pick theirs.

| Adds to a spot | Takes away |
|---|---|
| Clear shot at the target | Exposed to a second enemy |
| Hill or wall hides the hull but not the turret | Long drive under fire |
| Shows my thick armour, or sees their side or rear | Close to a teammate's spot |
| The right distance for this tank | On the skyline, or in the open |
| Two ways out | Already under artillery, or recently hit there |

- Add a stay-put bonus so they don't dither, and keep a chosen spot at least 5 s unless hit.
- **Peek and shoot:** roll out, fire, reverse behind cover to reload, come out somewhere slightly different. Players remember this as "clever".
- **Angle the hull** 25–35° to the main threat when stopped. Never show a side while reloading.
- **Fall back** when under 35% health or when two enemies have the angle. Reverse out of sight, repair, return.

### 11.4 Shooting like a gunner
- Pick targets by *value*: can I go through it, is it hurt, is it aiming at me, is it on the objective. Not simply "nearest".
- Use the shared `shotResult()` to choose where to aim: turret ring, lower front, side, tracks. If nothing works from here, aim for the tracks or move to a flank. Don't plink.
- Use the shared `intercept` and `gunAngles`. Lay the gun, wait for the aim circle to settle, then fire.
- **Aim error is a slow drift, not noise.** Keep one error offset per target, starting at 2.5 m at 400 m. Halve it after each shot they watch land. Grow it again when the target changes speed or direction.
- **Check the line of fire.** If a friend is within 3 m of it, hold and shift sideways.
- Fire a guess at the last known place sometimes. It feels alive and pins the player.

### 11.5 Fighting as a team
One light "commander" per side thinks every 3 s and hands out jobs:
- **Base of fire:** two or three tanks shoot from cover and keep heads down.
- **Flankers:** one or two take a covered route to your side while the others fire. They go only when the base of fire is in place.
- **Hold:** stay on the objective, spread around it facing likely approaches.
- **Reserve:** goes wherever the line is losing.
- At most three tanks aim at the player at once on Normal (two on Easy, four on Hard). The rest manoeuvre, take other targets or hold objectives.
- Attacks come in pushes, with a quiet spell to repair and move. If half a group dies, the rest fall back and regroup.
- **Say it aloud.** Short radio lines and gestures: "He's reloading!", "Going left!", "Falling back!" Players only credit intelligence they notice.

### 11.6 Every enemy thinks differently

| Tank | Way of thinking | How you beat it |
|---|---|---|
| Crab | Fast, circles for your rear, runs when hit, lays mines behind it | Break its tracks, back against a wall |
| Squid | Steady front-liner, angles its hull, peeks and shoots | Bait the shot, then push while it reloads |
| Eel | Ambusher with no turret. Picks a long view, fires twice, moves | Flank it; it turns slowly |
| Octopus | Shells where you've *been*. Warns with a whistle | Keep moving, or fly at it |
| Puffer | Covers the others from the air, hugs buildings | Kill it from the ground first |
| Gallow | Studies you. If you snipe he closes; if you rush he backs up angled. Calls help at 60% and 30% | Make him turn, hit the side |

Allies use the same brain. They should flank when I hold, cover me when I'm hurt, and never drive in front of my gun.

**Fighters:** use height and speed as in section 7. Climb above, dive, fire a burst under a second long, pull up and away. In trouble they dive for speed, turn across me, or drag me over flak. Working in pairs, one baits while the other attacks. They can stall, overshoot and crash if I trick them.

### 11.7 Smart but fair
- Difficulty changes reaction time, aim drift, teamwork and how many attack. **Never** health, damage or knowledge.
- Reaction to a new sighting: 0.9 s Easy, 0.5 s Normal, 0.3 s Hard, plus the glint and tone at least 0.6 s before firing at me.
- The first shot at an unaware player lands close, not on them. Nobody fires from beyond 900 m or from where I couldn't see them.
- Give each crew a small random nerve, aggression and aim, so no two behave alike.

### 11.8 Build and prove it
- Plain states: travel, search, take position, peek and shoot, flank, fall back, unstick. Scoring picks the state. Files: `war/ai/nav.ts`, `senses.ts`, `positions.ts`, `gunner.ts`, `commander.ts`, `types.ts`. No drawing in any of them.
- Tanks think on different frames. All AI together stays under 1.5 ms a frame with 20 tanks.
- **F4 shows their minds:** path, state, chosen spot and its score, last known enemy place, aim error, job.
- **Automatic battle test:** 20 seeds of each mission without drawing, checking every target in the table above, plus: flankers reach a side or rear angle in 40% of attacks, and no tank idles over 6 s without a reason it can name.
- **The human test:** record a 60 s clip of one fight from above. If a stranger couldn't say what each tank is trying to do, keep working.

---

## 12. Graphics: far superior, and built to feed game feel (top priority)

**Look before you change anything.** The screenshots saved in `docs/shots` look much worse than the game does at Medium and High, so never judge from those. I rendered the 30 December build at 1280×800 on High. Take your own set first: chase view, low angle beside the tank, in the scope, village street, river bank, forest edge, and the air at 200, 600 and 1,500 m. Use the same spots and time after every step.

**Already good, keep:** the tank models, thick grass near the tank, crushed tracks, house breakage, explosions, the photographed sky, distant blue mountains.

**What makes it look like a browser game today:**
1. **Trees are the worst thing on screen.** Leaf edges are hard and jagged, the foliage breaks into speckles and stripes you can see through, and the broadleaf trees are a few big lumps on a stick.
2. **Nothing sits in the world.** No soft darkening where tank meets ground, under the tracks, at wall bases, in grass or inside forests, so everything seems pasted on.
3. **The light is flat.** Sun and shade are too alike in colour, and the grass, road and tank share one yellow-brown.
4. **The road is a stripe of grey noise,** with no ruts, crown, edges or puddles.
5. **The Maus looks like painted plastic,** the same orange-brown all over with little difference between steel, paint, rubber and mud.
6. **From the air it's a model railway:** washed-out haze, forests cut out like stickers, evenly dotted boulders, no fields, no paths, a bare brown stripe either side of the river.
7. **The interface covers the picture.** Big buttons, panels, map and a help line fill the edges.
8. **It's already over its draw budget:** 332–401 draws a frame, against the 250 goal, and 2.2 million triangles on High. Every step below must pay for itself.

### 12.1 The picture pipeline (do this first, everything depends on it)
- Render the scene to a half-float target with 4× multisampling, then **one** combined final pass: exposure, bloom, tone curve, grade, light sharpening, dithering, vignette. Merge the passes; don't chain six. Turn tone mapping off in the renderer once the pass does it.
- **Compare ACES (now) with AgX** in the same nine shots. ACES pushes fire and sunlit grass toward harsh, oversaturated colour. Keep whichever holds detail in flame cores *and* grass.
- **Grade:** warm sun, cool blue-grey shade. Mud, steel and stone stay near neutral so that muzzle flash, tracers and fire are the brightest, most colourful things on screen. That contrast is most of what makes a shot feel powerful.
- **Auto exposure,** gentle: a dark forest opens up over 1.5 s, and a big blast makes the view dip by about 15% for 0.2 s.
- **Bloom** only on real light: flashes, fire, tracers, sun on metal. Never on clouds or pale walls.

### 12.2 Grounding: shadows and contact
- **Three shadow cascades,** 0–40, 40–180 and 180–900 m, each snapped to whole shadow pixels so the edges stop crawling. Refresh the far one every fourth frame. Soft edges that widen with distance.
- **Tank contact:** a soft dark shape under the hull and each track that follows the slope and fades as the tank lifts. Cheap, and on at every quality.
- **Screen-space ambient occlusion** at half resolution with a blur, on Medium and High. Try N8AO, which is made for three.js. Tight radius (0.6–1.5 m), and strongest in creases. If it costs over 2.5 ms, keep it for High.
- **Baked darkness:** under tree crowns, along wall bases, in ditches and between houses, stored in the ground's data. Free at run time.
- Cloud shadows drifting over the valley, at the same speed as the clouds.

### 12.3 Trees and plants
- **Fix the speckling first.** The likely cause is a hard alpha cut-off on shrinking textures. Turn on alpha-to-coverage with multisampling, rebuild each smaller texture level so it keeps the same leaf coverage, and pad leaf colours outward. Check it from 5 to 300 m, standing and moving.
- Replace the leaf cards: 60–120 smaller clusters per tree, real leaf and needle-branch textures (CC0), normals bent from the crown centre, darker inside, lighter outside.
- **Light through leaves** when looking toward the sun, faked with one extra term. This alone makes foliage look alive.
- Five species or shapes with age, lean and broken tops. Dead and shelled trees near the fighting.
- Beyond about 180 m, flat pre-drawn versions from eight angles, faded over with a dither so they never pop. From the air, crowns drawn from above.
- Forest edges: tall grass, then bushes, then young trees, then the big ones. Never a straight cut.
- Trunk sways slowly, branches faster, leaves quickest. **A Maus shot 15 m away whips them back;** a near explosion strips leaves.

### 12.4 Ground, road, grass and river
- **Shape:** height points are 9.4 m apart, which is why slopes look smooth. Add a fine mesh ring around the camera (about 0.6 m near, blending outward without popping) for ruts, banks, ditches and shell holes. Anything over 5 cm goes into the physics too.
- **Road:** raised centre, two worn wheel ruts, grass down the middle, crumbling edges, puddles that mirror the sky, ditches, cart tracks and shell damage.
- **Grass:** soften the contrast between blades, blend blade roots into the ground colour below, mix three heights with weeds and seed heads, and make the far field match the near grass exactly at the changeover. Light through the blades at low sun.
- **Mud:** wet, dark and shiny. Tracks press in with raised edges and hold water.
- **Rock:** sharp strata and cracks, scree beneath, moss on top.
- **River bank:** reeds, stones, wet sand, roots, undercut edges. Water shows depth, flow around bridge piers, foam at stones, and reflections that break up with ripples. Shells raise tall columns.
- **Fields:** hedges, stone walls, ploughed lines, crops and orchards, laid out along roads and villages. This is what makes the ground readable from the air.
- Cluster boulders below cliffs and along streams. Remove the even scatter.

### 12.5 The Maus and other tanks
- Separate the materials clearly: worn paint, bare steel on edges and hatches, dry rubber, dark oily running gear, dull glass, canvas. Pull the orange down and vary it by panel.
- Fine normal detail for weld lines, casting grain, bolts and scratches, visible from the chase camera.
- **It changes as I play:** mud climbs the hull and dries, dust settles, rain washes, soot around the muzzle, bright scrapes where shells bounced, glowing holes where they went through, torn skirts.
- Every loose thing moves: antenna whips on firing, tow cables and chains swing, exhaust flaps rattle, hatches jump.
- Track links sag between wheels and follow bumps; each road wheel rides up and down separately.
- A thin light edge on tanks against dark forest, so I can always find them. Enemies must read as tanks at 400 m without the marker.

### 12.6 Effects that make a shot feel violent
- **Muzzle blast:** a white core for two frames, a shaped side-jet from the muzzle brake, an orange ball, then thick smoke that rolls, thins and drifts. It lights the ground, the hull and the smoke itself.
- **Pressure wave:** a fast ring that flattens grass, kicks up dust and shivers puddles. A very faint heat ripple on High.
- **Smoke** lit by the sun and dark underneath, soft where it meets ground and hull, all moved by one shared wind. Use flip-book animation, not one still puff scaling up.
- **Explosions in four beats:** flash, dirt thrown in heavy clods that land and stay, a dark rolling column, then haze that hangs for 20 s.
- **Impacts** match the surface: chalk-white dust from plaster, brick chips, bark and splinters, mud slaps, sparks from armour with a bright scar.
- **Tracks:** clods fly off the back in mud, dust hangs in the dry, spray in water, more of it with speed and turning.
- The far battlefield is alive: distant flashes behind hills, smoke columns, tracers at dusk, birds scattering from a shot.

### 12.7 Air and sky
- Two layers of haze: thin and blue far away, thicker and pale in the valley floor. Reduce it by about a third from above, because at 350 m the land is washed out. Warm it toward the sun.
- Real clouds at 600–1,200 m, soft puffs in instanced clusters matched to the photographed sky. Flying into one whitens the view, streams past and rocks the plane.
- **Speed must be visible:** wisps, wingtip trails, propeller blur, ground detail rushing by at low height.
- A different mood for each mission: clear afternoon, low golden sun with long shadows, grey drizzle with wet armour, dawn mist in the river valley, smoky dusk. Same map tools, five memorable pictures.
- Sun shafts through trees and smoke, on High only.

### 12.8 Camera and interface are graphics too
- Lower, closer chase camera: 11–13 m back, looking slightly up past the turret, so the Maus looks *huge*. Today it looks down on it like a toy.
- Field of view widens slightly with speed and tightens when I hold aim. Small slow drift from the engine when idle, off in calm mode.
- **Clear the screen.** No button row by default for keyboard players: show it for touch, or while holding Tab. Small health and shell read-out bottom left, map that can be hidden, no permanent help line. Fade anything that isn't changing.
- Thin, slightly aged gunsight lettering. No glowing web-page panels in battle.

### 12.9 Quality levels and speed
| | Low | Medium (must look great) | High |
|---|---|---|---|
| Shadows | one snapped map | 2–3 cascades, 1024 | 3 cascades, 2048 |
| Contact darkening | shape under tank, baked | plus half-size occlusion | full |
| Trees | flat past 70 m | flat past 150 m | flat past 220 m |
| Grass reach | 36 m | 65 m | 90 m |
| Smoke | hard edge | soft | soft and sun-lit |
| Render scale | 65–85% | 75–100% | up to screen |

- Judge **Medium** hardest. It's what most MacBooks will use.
- **Get the draws down first:** merge village walls and props per area, draw distant tanks as one mesh, don't draw trees and grass into shadow maps where nobody sees them, cull by area.
- Budget on Medium at 60 fps: shadows 3 ms, scene 7 ms, effects 2 ms, final pass 1.5 ms. Physics and AI under 5 ms. No frame over 25 ms in the biggest fight.
- When it runs slow, lower the render scale in 10% steps (never under 65%) before removing anything. Let it recover slowly so it doesn't flicker between sizes.
- Stop making new objects each frame in the battle loop: `stepShells`, `muzzlePos`, `gunDir` and the HUD all do, and the clean-up causes hitches. Compile all shaders on the loading screen.
- **Depth:** raise the near distance from 0.5 m to 1 m in the tank and 2 m in the plane, and test reversed depth in our three.js version. Avoid the logarithmic depth buffer; it costs speed.
- Browser tests use software rendering and can't measure speed. Add an **F3** overlay (fps, slowest frame, draws, triangles, graphics and physics time) and I'll read you the numbers.

### 12.10 How to work on looks
- One change at a time, same nine shots before and after. Keep it only if it clearly looks better *and* stays in budget. A stack of small effects is not the goal; light, contact and trees are.
- Use real CC0 sources (Poly Haven, ambientCG) for leaves, bark, rock, mud and ground cover. Don't draw textures in code where a photograph would do. Log each in `docs/assets.md`.
- After each step ask: does the tank look heavy? Does it belong in this place? Where does my eye go? Would this pass as a real game's screenshot? List the three worst things left, and fix the worst next.
- Have an agent that didn't build it compare before and after without being told which is which.

---

## 13. A firing range, so we can tune instead of guess

Build this right after section 2. Open it from the mission list as "The Range":
- Targets at 200, 400, 800, 1,200 and 1,500 m, on flat ground and on tilted ramps of 5°, 10° and 15° in every direction.
- One of each enemy tank, with a key to show armour, internal parts and hitboxes in colour.
- Moving targets, circling planes at set speeds, bomb circles.
- An overlay that draws the predicted path, the real path and the miss distance, plus speed, wing angle, g and energy for the plane.
- Sliders for the main numbers, with a button that copies the values as text for me to paste back to you.

---

## 14. Order, tests and "done"

**Order:**
1. Section 2, bugs 1, 2, 6, 7 and 12, then the Range.
2. Picture pipeline, grounding and trees (12.1–12.3), so the game looks better early.
3. AI driving, senses and shooting (11.1, 11.2, 11.4).
4. Player driving, armour and hitboxes (sections 5 and 6).
5. AI positions, teamwork and personalities (11.3, 11.5, 11.6).
6. Ground, tanks, effects and camera (12.4–12.6, 12.8), together with sound and feedback (section 10).
7. Flight, bombs, missiles, flak, fighter AI, and air and sky (sections 7, 8 and 12.7).
8. Deaths, then a last pass over sections 11 and 12.

Commit after every item. The game must be playable at each commit.

**Tests that must exist and pass:**
- Gun on slopes, drop marks, bomb marker, lead: the limits given above.
- `shotResult`: same input gives the same output 50 times, and the reticle agrees with the result in 200 cases.
- Rays fired at every tank from 500 directions: the hitbox outline matches the drawn model within 10 cm.
- Coasting: 15–28 m from full speed on the flat, under 0.5 m of creep in 10 s on an 18° slope.
- Plane: every row of the handling table within 10%. Total energy never rises with the engine off. Ten minutes of random input with no broken numbers.
- The same battle at 30, 60 and 120 Hz gives the same result.
- Every loss of the Maus or plane has a named cause.
- The AI battle test: every target in the section 11 table, over 20 seeds of each mission.
- Medium stays under 250 draws in all nine graphics shots.
- The bot wins each mission on Easy without the scope.
- All existing tests still pass.

**Before you tick anything:** play it as a new player, take before and after screenshots, and have an agent that didn't write it try to break it. Then compare honestly: does firing feel heavy with the sound off? Can I tell what my shot did without reading? Do I know why I died? Did an enemy surprise me by being clever? Would a screenshot pass for a real game? If any answer is no, it isn't done.

**When it's all finished,** give me in plain English: what changed, three things to try, and anything you couldn't check.
