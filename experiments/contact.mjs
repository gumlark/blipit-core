// Standalone Node experiment. No game, package or production dependency.
import RAPIER from "@dimforge/rapier3d-compat";
import assert from "node:assert/strict";

await RAPIER.init();
const radius = 0.0368;
const barrelRadius = 0.033;
const barrelSpeed = 30;
const clearance = radius + barrelRadius;
const vec = (x, y, z) => ({ x, y, z });
const zero = vec(0, 0, 0);

// A level, translating barrel isolates the contact solver from the swing path.
// The barrel's axis is Z. A sphere travels in +X with 8 m/s along the barrel.
// Shift the start by fractions of a step, so contact is not locked to a tick.
function measure(hz, speed, offset, phase, target, mode) {
  const world = new RAPIER.World(zero);
  try {
    world.timestep = 1 / hz;
    world.integrationParameters.maxCcdSubsteps = mode === "off" ? 0 : 1;
    const moving = target === "barrel";
    const batSpeed = moving ? barrelSpeed : 0;
    const closing = speed + batSpeed;
    const x0 = (-phase * closing) / hz;
    const timeToAxis = (3 - x0) / closing;
    const ball = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x0, offset, -8 * timeToAxis)
        .setLinvel(speed, 0, 8)
        .setCcdEnabled(mode === "on")
        .setCanSleep(false),
    );
    world.createCollider(
      RAPIER.ColliderDesc.ball(radius).setMass(0.145).setRestitution(0.5).setFriction(0),
      ball,
    );
    const obstacle = world.createRigidBody(
      (moving
        ? RAPIER.RigidBodyDesc.kinematicPositionBased()
        : RAPIER.RigidBodyDesc.fixed()
      ).setTranslation(3, 0, 0),
    );
    const shape = moving
      ? RAPIER.ColliderDesc.capsule(0.2, barrelRadius).setRotation({
          x: Math.SQRT1_2,
          y: 0,
          z: 0,
          w: Math.SQRT1_2,
        })
      : RAPIER.ColliderDesc.cuboid(0.02, 20, 20);
    world.createCollider(shape.setFriction(0).setRestitution(0.5), obstacle);
    let hit = false;
    let first = null;
    for (let i = 1; i <= Math.ceil((timeToAxis + 0.04) * hz); i++) {
      if (moving) obstacle.setNextKinematicTranslation(vec(3 - (i * batSpeed) / hz, 0, 0));
      world.step();
      const v = ball.linvel();
      if (v.x < speed - 1) {
        hit = true;
        first ??= i;
      }
    }
    const { x, y, z } = ball.linvel();
    // Exact frictionless infinite-mass impact with restitution 0.5.
    const ny = moving ? offset / clearance : 0;
    const nx = -Math.sqrt(Math.max(0, 1 - ny * ny));
    const impulse = 1.5 * closing * nx;
    const error = Math.hypot(x - (speed - impulse * nx), y + impulse * ny, z - 8);
    return { hit, first, x, y, z, error };
  } finally {
    world.free();
  }
}
for (const target of ["wall", "barrel"]) {
  for (const mode of ["off", "on"]) {
    for (const hz of [50, 120, 480]) {
      for (const offset of target === "wall" ? [0] : [0, 0.045, 0.075]) {
        const results = [];
        for (const speed of [38, 49])
          for (let i = 0; i < 16; i++) {
            const run = () => measure(hz, speed, offset, i / 16, target, mode);
            const sample = run();
            assert.deepEqual(sample, run());
            results.push(sample);
          }
        const hits = results.filter((r) => r.hit);
        const worst = Math.max(0, ...hits.map((r) => r.error)).toFixed(3);
        console.info(
          target,
          mode,
          hz,
          offset,
          hits.length + "/32",
          "largest error for hits",
          worst,
        );
      }
    }
  }
}
const barrel = new RAPIER.Capsule(0.2, barrelRadius);
const ballShape = new RAPIER.Ball(radius);
const ballRot = { x: 0, y: 0, z: 0, w: 1 };
const batRot = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
function sweep(hz, speed, offset, phase) {
  const closing = speed + barrelSpeed;
  const x0 = (-phase * closing) / hz;
  const axis = (3 - x0) / closing;
  const exact =
    offset < clearance ? axis - Math.sqrt(clearance ** 2 - offset ** 2) / closing : null;
  for (let i = 0; i <= Math.ceil(axis * hz); i++) {
    const t = i / hz;
    const result = ballShape.castShape(
      vec(x0 + t * speed, offset, (t - axis) * 8),
      ballRot,
      vec(speed, 0, 8),
      barrel,
      vec(3 - t * barrelSpeed, 0, 0),
      batRot,
      vec(-barrelSpeed, 0, 0),
      0,
      1 / hz,
      true,
    );
    if (result)
      return exact === null ? "false positive" : Math.abs(t + result.time_of_impact - exact);
  }
  return exact === null ? "clear" : "missed";
}
for (const hz of [50, 120, 480]) {
  for (const offset of [0, 0.045, 0.069, 0.07, 0.075]) {
    const results = [];
    for (const speed of [38, 49])
      for (let i = 0; i < 16; i++) {
        const r = sweep(hz, speed, offset, i / 16);
        assert.equal(r, sweep(hz, speed, offset, i / 16));
        results.push(r);
      }
    const errors = results.filter((r) => typeof r === "number");
    const clear = results.filter((r) => r === "clear");
    console.info(
      "pair cast",
      hz,
      offset,
      "hits",
      errors.length,
      "clear",
      clear.length,
      "wrong",
      32 - errors.length - clear.length,
      "max time error (us)",
      (Math.max(0, ...errors) * 1e6).toFixed(2),
    );
  }
}
// A rotating capsule, with a pivot 65 cm from its centre. t=0 is the
// crossing of the ball's and bat's axes. Y is constant, so the exact
// minimum separation equals the absolute height at that instant.
const pivot = 0.65;
const halfLength = 0.2;
const omega = -barrelSpeed / pivot;
function relative(t, speed, offset, depth) {
  const x = speed * t;
  const z = depth + 8 * t;
  const sin = Math.sin(omega * t);
  const cos = Math.cos(omega * t);
  return vec(x * cos - z * sin, offset, x * sin + z * cos - pivot);
}
function exactImpact(speed, offset, depth) {
  if (offset > clearance) return null;
  let lo = -0.025,
    hi = 0;
  for (let i = 0; i < 52; i++) {
    const mid = (lo + hi) / 2;
    const { x, y, z } = relative(mid, speed, offset, depth);
    if (Math.hypot(x, y, Math.max(0, Math.abs(z) - halfLength)) <= clearance) hi = mid;
    else lo = mid;
  }
  return hi;
}
function rotating(hz, speed, offset, depth, phase, substeps) {
  const dt = 1 / (hz * substeps);
  const start = -Math.ceil(0.025 * hz) / hz - phase / hz;
  let a = relative(start, speed, offset, depth);
  for (let i = 0; i < Math.ceil((0.025 - start) / dt); i++) {
    const t = start + i * dt;
    const b = relative(t + dt, speed, offset, depth);
    // Rapier casts two linearly moving shapes. In the bat's local frame
    // a chord between sampled positions approximates the relative arc.
    const velocity = vec((b.x - a.x) / dt, 0, (b.z - a.z) / dt);
    const r = ballShape.castShape(a, ballRot, velocity, barrel, zero, batRot, zero, 0, dt, true);
    if (r) return t + r.time_of_impact;
    a = b;
  }
  return null;
}
for (const hz of [50, 120, 480])
  for (const substeps of [1, 2, 4, 8]) {
    const errors = [];
    let hits = 0,
      missed = 0,
      incorrect = 0,
      clear = 0;
    for (const depth of [0.46, 0.65, 0.84])
      for (const offset of [0, 0.045, 0.069, 0.07, 0.075]) {
        for (const speed of [38, 49])
          for (let i = 0; i < 16; i++) {
            const exact = exactImpact(speed, offset, depth);
            const result = rotating(hz, speed, offset, depth, i / 16, substeps);
            if (result === null) {
              if (exact === null) clear++;
              else missed++;
            } else if (exact === null) incorrect++;
            else {
              hits++;
              errors.push(Math.abs(exact - result));
            }
          }
      }
    console.info(
      "rotating",
      hz,
      substeps,
      JSON.stringify({
        hits,
        missed,
        clear,
        incorrect,
        worstUs: +(1e6 * Math.max(...errors)).toFixed(1),
      }),
    );
  }
