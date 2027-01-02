# BlipIt physics

This optional ES module tests a moving sphere against a rigid capsule in a right-handed world. It reports the first contact and the surface velocity at that point. Each game owns its response model, rules and replay data.

```ts
import { loadPhysics } from "@gumlark/blipit-physics";

const physics = await loadPhysics();
const contact = physics.sweepSphereCapsule({
  duration: 0.02,
  sphere: {
    position: { x: -1, y: 0.045, z: 0 },
    velocity: { x: 38, y: 0, z: 0 },
    radius: 0.0368,
  },
  capsule: {
    start: { x: 0, y: 0, z: -0.2 },
    end: { x: 0, y: 0, z: 0.2 },
    velocity: { x: -30, y: 0, z: 0 },
    radius: 0.033,
  },
});
```

## Loading

Importing the entry point leaves Rapier unloaded. Call `loadPhysics()` only for modes that need it. Concurrent calls share an initialization promise in the current JavaScript realm. The pinned `@dimforge/rapier3d-compat` 0.21.0 dependency embeds its WASM. Use dynamic import splitting in your bundler. Keep the optional chunk available for offline modes that need it. If initialization fails, the promise rejects and the host can keep its existing behavior. The query API creates no world. The optional stepper below works with a world the game owns.

## Motion and accuracy

Supply the initial sphere centre and the two endpoints of the capsule's axis in metres, excluding the rounded ends. Equal endpoints represent a sphere. Velocities are in metres per second. The optional pivot starts at the axis midpoint by default. It translates at the capsule's velocity. The optional angular velocity is a world vector in radians per second. Its direction sets the rotation axis by the right-hand rule. Both capsule velocities default to zero. Split accelerating trajectories into intervals with constant velocity and angular velocity.

Use positive finite radii, duration in seconds and `tolerance` in metres. The default tolerance is 10 micrometres. A nonnegative `margin` in metres can bound uncertainty in relative position over the interval. It defaults to zero. For a positive margin the classification must also hold with the combined radius reduced by that amount for a hit, or increased for a miss. Time, normal, surface point and velocity always describe the nominal geometry.

- `hit` includes the bracket `[time - timeError, time]` in seconds, a world-space capsule surface `point`, the unit `normal` pointing toward the sphere, the capsule's `surfaceVelocity` at that point and signed `separation` in metres. The upper endpoint is a verified overlap. An existing overlap has time zero and may exceed the tolerance.
- `miss` means the entire interval cleared the capsule.
- `uncertain` gives a range `[from, to]` to inspect. Exact grazes, ambiguous margins, undefined normals, insufficient precision or exhausted subdivision budgets can produce this result. Use an explicit game fallback or a finer motion sample. Keep unresolved contacts distinct from confirmed hits.

The query transforms the sphere into the rotating capsule frame. For relative linear speed v, angular speed w and maximum sphere-to-pivot distance d, the relative acceleration is bounded by `2wv + w²d`. Over a time span h, the curve stays within that bound times `h² / 8` of its chord. Rapier shape casts predict contact on short chords. A separating plane must clear the entire enlarged chord to reject an interval. A hit requires a verified overlap on the actual curve after earlier intervals have been excluded. Subdivision proceeds in time order with a limit of 512 refinements and depth 48 per sweep.

Run `node --test packages/physics/physics.test.js` from the workspace root. The tests compare translations with a geometric solution, rotations with an independent bisection, and check near misses, uncertainty, end caps and moving pivots. See [contact experiments](https://github.com/gumlark/blipit-core/blob/main/docs/physics.md). BlipIt physics is GPL-3.0-only. [Rapier](https://github.com/dimforge/rapier.js) is Apache-2.0.

## Continuous rigid-body interactions

Use `createWorldStepper` with your existing initialized Rapier world. Add all rigid bodies first, including fixed bodies for surfaces. Give each body a stable string ID and name its solid colliders in attachment order. The same clock can follow a ball, stick, player links and boards.

```js
import { createWorldStepper } from "@gumlark/blipit-physics";

// The host created this world and its bodies in a deterministic order.
world.timestep = 1 / 500;
const clock = createWorldStepper({
  world,
  stepsPerTick: 10,
  bodies: [
    { id: "floor", body: floor, parts: ["surface"] },
    { id: "player-8/right-foot", body: foot, parts: ["heel", "toe"] },
  ],
});
try {
  const frames = [clock.read()];
  for (let i = 0; i < 10; i++) frames.push(clock.advance());
  // Frame 10 ends the first 50 Hz game tick. Save the samples needed for playback.
} finally {
  clock.close();
  world.free();
}
```

Use SI units with Y up. Apply inputs before advancing. The clock must be the only caller of `world.step()`. Keep the same timestep and registrations throughout. Each call advances one substep and returns detached body and contact data ordered by body ID and collider index. `read()` samples without advancing. The host can retain or discard frames without affecting the simulation.

A contact episode starts with an impulse or overlap, persists while Rapier retains its manifold and ends when the manifold disappears. Use `touching` for the end-of-step geometry of a reported pair. A positive gap cannot count as overlap. If the two surface points disagree with the signed gap and normal beyond float32 rounding tolerance, the pair appears in `frame.unverified`. In that case `touching` is null even when the solver supplied an impulse. The rejected geometry alone cannot start an episode. Preserve the measured impulse and treat the final position of contact as unknown.

A positive impulse can occur without remaining overlap. A cached manifold can persist with no load. The solver points and per-contact samples can have different counts. Keep tangent impulses in the solver basis. A substep does not give the exact first time of impact. Use sweeps for refined timing. This API does not detect every transient contact.

`const restore = clock.checkpoint()` captures an in-memory branch point. Each `restore()` gives an independent `{ world, bodies, clock }`. Close and free each copy. Store game state, input position, random state and controller bindings separately. A checkpoint uses the same Rapier build and is unsuitable for portable saves. See the [design and adoption checks](https://github.com/gumlark/blipit-core/blob/main/docs/continuous-world.md).

Run `node --test packages/physics/physics.test.js packages/physics/world.test.js` for the full package.
