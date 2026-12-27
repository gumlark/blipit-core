# Contact at game speed

**Recommendation** — Test Rapier's pairwise shape casts against recorded swings and stick movements. Keep the current engines authoritative until contact timing, energy transfer, save continuity and device cost pass. This comparison changes no game, default setting or package dependency.

## Reproduce the baseball probe

Use a clean temporary directory outside the workspace. Copy [contact.mjs](../experiments/contact.mjs) there, then run these commands with Node 24 or newer.

```sh
npm install --ignore-scripts --no-save --package-lock=false @dimforge/rapier3d-compat@0.21.0
node contact.mjs
```

The fixture uses a 145 g sphere of radius 36.8 mm with zero gravity, damping and friction. It approaches at 38 or 49 m/s along X with another 8 m/s along Z. Varying the starting distance puts the impact at 16 different positions within a step. This isolates contact timing. It does not model drag, spin, wood flex or a player's grip. The expected rebound against a fixed wall with restitution 0.5 is −19 or −24.5 m/s in X, retaining 8 m/s along Z.

## Wall comparison

| Library                                                                                       | Observation                                                                                                                                                                                                                                                                                                                                       | Delivery cost measured separately                                                                                                                |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Rapier 0.21.0](https://rapier.rs/docs/user_guides/javascript/rigid_body_ccd/)                | All 32 wall cases rebounded at each of 50, 120 and 480 Hz with continuous collision detection. With sweeps off, 3, 7 and 28 rebounded respectively.                                                                                                                                                                                               | Apache-2.0. The compatibility ESM is 1,644,109 bytes gzip including the embedded WASM.                                                           |
| [Ammo.js](https://github.com/kripken/ammo.js/commit/c8779e60159d428f11ff1eb553dc9b6b6e2d317a) | At phase zero all four discrete 50 and 120 Hz cases passed through the wall. Swept collision stopped them, but outgoing normal speeds ranged from 0.08 to 16.58 m/s instead of 19 or 24.5.                                                                                                                                                        | zlib. Loader and WASM total 344,829 bytes gzip. This build uses [Bullet 2.82 with a patch](https://github.com/kripken/ammo.js#upstream-version). |
| [Cannon-es 0.20.0](https://github.com/pmndrs/cannon-es/tree/v0.20.0)                          | All four phase-zero discrete cases passed through. At 49 m/s and 50 Hz, 8 manual substeps returned just 7 of 16 shots. With 32, all returned but normal speed ranged from 18.39 to 32.36 m/s.                                                                                                                                                     | MIT. Full ESM 74,600 bytes gzip before minification. No WASM.                                                                                    |
| [Jolt 1.1.2](https://github.com/jrouwe/JoltPhysics.js)                                        | Separate shallow angle trial at 15° and 20° from the wall plane, 120 Hz, 16 phases, two speeds, radius 36.6 mm and restitution 0.65. Discrete missed 17 of 64. LinearCast detected all 64 but lost distance during the step. Four internal steps and a 0.02 penetration fraction reduced the 15° tangential error below 0.002 mm in that fixture. | MIT. Separate glue and WASM 891,853 bytes gzip. The 128 MiB WASM heap capacity observed is not resident memory.                                  |

The [Jolt motion quality notes](https://jrouwe.github.io/JoltPhysics/_motion_quality_8h.html) describe lost time on contact. The Jolt trial uses different angles and coefficients and cannot be ranked directly against the other wall tests. Byte counts describe each tested distribution, not incremental game bundle sizes. Only the Rapier phase sweep and barrel cases are in the linked executable.

## Moving barrel

For the translating trial a 40 cm capsule with radius 33 mm moves at 30 m/s against the pitch. At 120 Hz the normal world solver with CCD changed the ball's X velocity by more than 1 m/s in only 12 of 32 central hits and 12 of 32 hits offset by 45 mm. It also disturbed 2 of 32 balls offset by 75 mm that should have missed. A velocity change counts as a response, not necessarily an accurate result.

Calling `Shape.castShape` with both velocities instead distinguished 288 of 288 contacts and 192 of 192 misses. The largest time error was 19.35 microseconds versus the geometric solution. These include offsets of 69 and 70 mm around a combined radius of 69.8 mm.

The rotating fixture puts the barrel centre 65 cm from a pivot. Its angular speed is 30/0.65 radians per second. In the barrel frame the ball follows a curve. Cast one chord or several shorter chords and compare the first reported time to a bisection reference. Each row covers 288 true contacts and 192 misses at three positions along the barrel.

|  Hz | Casts per step | Missed hits | False hits | Largest timing error on detected hits |
| --: | -------------: | ----------: | ---------: | ------------------------------------: |
|  50 |              1 |         106 |          4 |                              1,308 µs |
|  50 |              8 |           0 |          0 |                               10.6 µs |
| 120 |              1 |          20 |          6 |                                288 µs |
| 120 |              4 |           4 |          0 |                               11.3 µs |
| 120 |              8 |           0 |          0 |                              999.9 µs |
| 480 |              4 |           0 |          0 |                               28.5 µs |

Higher rates alone did not guarantee lower time error. In a separate hockey trial the other team also saw differences between translating pads and rotating blades. Do not tune a shared threshold to one geometry.

## Replay and next tests

The independent Rapier wall check compared 240 steps for two speeds, two rates and three CCD settings twice in Node 24, Chromium 149, Firefox 151 and WebKit 26.5 on the same Windows host. All 12 traces and final snapshots matched byte for byte. It also recorded up to 9.61 mm of sampled penetration. Ammo repeated in a Chromium worker and main thread. Jolt and Cannon repeated within Node. None of these results certifies a restored live season on another device.

- Capture real game inputs and compare bat, glove, skates, boards and stick contact against slow motion. Include thin edges, rotation, near misses and a late bounce.
- Record first contact time, normal and point, validate the witness against the actual rotating geometry and measure the effect on exit speed and direction. Recheck misses as well as hits.
- Compare [pinned deterministic inputs](https://rapier.rs/docs/user_guides/javascript/determinism/) and save/reopen results on actual phones, offline workers and headless simulations. Budget cold start, memory, battery and sustained game speed. Keep experiments on a lazy import with a tested failure path.
- Keep rules, identity, strategies and historical saves in each game. If a library qualifies, a separate optional package can own the pinned dependency, initialization and tested contact queries. Do not ship a second copy of the WASM or load it for the directory.

## Game adoption

Baseball goes first. A game that opts into this adapter must have the engine ready before it simulates a pitch. Do not select a result according to download speed or swap engines mid-play. On a failed load keep the save intact and make the existing game available. Hockey keeps its own implement, ice, board, arena and equipment models.

Recorded results and saved game state stay intact. On a new engine revision, future plays may change in both new and resumed games. Replaying the same inputs within one revision must still be deterministic. The sports own measured mass, inertia, contact response, release conditions and aerodynamics. A Rapier query alone supplies none of the grip, strategy or air model.

The 120 Hz eight-subdivision outlier occurred at 49 m/s, 46 cm depth and zero vertical offset. On even phases the first reported contact was at the axis crossing, about 1 ms after first touch. Always check timing as well as classification.
