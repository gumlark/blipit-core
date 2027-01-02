import assert from "node:assert/strict";
import { test } from "node:test";
import R from "@dimforge/rapier3d-compat";
import { createWorldStepper } from "./index.js";

await R.init();
const vec = (x, y = 0, z = 0) => ({ x, y, z });

function arena(t, g = -9.81) {
  const world = new R.World(vec(0, g));
  world.timestep = 1 / 500;
  const bodies = [];
  function add(id, desc, shape, part) {
    const body = world.createRigidBody(desc);
    world.createCollider(shape, body);
    bodies.push({ id, body, parts: [part] });
    return body;
  }
  const start = () => createWorldStepper({ world, bodies, stepsPerTick: 10 });
  t.after(() => world.free());
  return { world, bodies, add, start };
}

const fixed = (x, y) => R.RigidBodyDesc.fixed().setTranslation(x, y, 0);
const dynamic = (x, y) => R.RigidBodyDesc.dynamic().setTranslation(x, y, 0).setCcdEnabled(true);
const box = (x, y, z) => R.ColliderDesc.cuboid(x, y, z);
const pair = ({ a, b }) => [a.body, b.body].join("/");

test("one step contains two players, dirt and a raised base, including reciprocal support", (t) => {
  const { add, start, bodies } = arena(t);
  // Reverse registration tests normal orientation independently of the solver's order.
  const foot = add("runner", dynamic(0, 0.114), box(0.085, 0.05, 0.05).setMass(5), "shoe");
  add("fielder", dynamic(0.169, 0.114), box(0.085, 0.05, 0.05).setMass(5), "glove");
  add("base", fixed(0, 0.032), box(0.2286, 0.032, 0.2286), "rubber");
  add("ground", fixed(0, -0.1), box(4, 0.1, 4), "dirt");
  const palm = add("arm", dynamic(-0.4, 0.045), R.ColliderDesc.ball(0.045).setMass(1), "palm");
  bodies.reverse();
  const clock = start();
  const initial = clock.read();
  assert.equal(initial.step, 0);
  const first = clock.advance();
  const touch = first.contacts.find((c) => pair(c) === "base/runner");
  assert.equal(touch.phase, "begin");
  assert.equal(touch.b.part, "shoe");
  assert.ok(touch.touching && touch.touching.separation <= 0);
  assert.ok(
    touch.patches.some(
      (p) => p.normal.y > 0.99 && p.impulse > 0 && Math.abs(p.points[0].y - 0.064) < 0.001,
    ),
  );
  const hand = first.contacts.find((c) => pair(c) === "arm/ground");
  assert.ok(hand.patches[0].normal.y < -0.99 && hand.patches[0].impulse > 0);
  assert.equal(first.contacts.filter((c) => pair(c) === "fielder/runner").length, 1);
  touch.a.body = "tampered";
  first.bodies[0].position.y = 999;
  assert.deepEqual(
    clock.read().bodies.map((b) => b.id),
    ["arm", "base", "fielder", "ground", "runner"],
  );
  assert.ok(clock.read().bodies[0].position.y < 0.05);
  assert.equal(clock.advance().contacts.find((c) => pair(c) === "base/runner").phase, "persist");
  palm.applyImpulse(vec(0, 2), true);
  foot.applyImpulse(vec(0, 10), true);
  const frames = Array.from({ length: 45 }, () => clock.advance());
  // Geometric separation is immediate even if the cached solver pair lasts longer.
  for (const f of frames.slice(1)) {
    for (const c of f.contacts.filter((c) => ["arm/ground", "base/runner"].includes(pair(c))))
      assert.equal(c.touching, null);
  }
  for (const key of ["arm/ground", "base/runner"]) {
    const ends = frames
      .flatMap((f) => f.contacts)
      .filter((c) => pair(c) === key && c.phase === "end");
    assert.equal(ends.length, 1);
    assert.deepEqual(ends[0].patches, []);
  }
  assert.ok(frames.at(-1).bodies.at(-1).position.y > 0.14);
  assert.equal(initial.bodies.at(-1).position.y, Math.fround(0.114));
});

test("a hit changes both bat and ball, independently of recording cadence", (t) => {
  function run(record) {
    const { add, start } = arena(t, 0);
    add(
      "bat",
      dynamic(-0.1, 0).setLinvel(2, 0, 0),
      R.ColliderDesc.capsule(0.35, 0.033).setMass(0.88).setRestitution(0.5),
      "barrel",
    );
    add(
      "ball",
      dynamic(0.1, 0).setLinvel(-4, 0, 0),
      R.ColliderDesc.ball(0.0368).setMass(0.145).setRestitution(0.5),
      "cover",
    );
    const clock = start();
    const film = [];
    const events = [];
    let frame;
    for (let i = 0; i < 40; i++) {
      frame = clock.advance();
      if (record) film.push(JSON.parse(JSON.stringify(frame)));
      events.push(...frame.contacts);
    }
    assert.equal(events.filter((c) => c.phase === "begin").length, 1);
    const [ball, bat] = frame.bodies;
    assert.ok(bat.velocity.x < 2 && ball.velocity.x > 0);
    assert.ok(Math.abs(0.88 * (bat.velocity.x - 2) + 0.145 * (ball.velocity.x + 4)) < 0.00001);
    if (record) {
      assert.equal(film[9].step, 10);
      assert.deepEqual(film[39], JSON.parse(JSON.stringify(frame)));
      assert.deepEqual(clock.read(), frame);
    }
    return { frame, events };
  }
  assert.deepEqual(run(true), run(false));
});

test("the same puck rebounds from the boards to the blade in one world", (t) => {
  const { add, start } = arena(t);
  add("ice", fixed(0, -0.1), box(3, 0.1, 3).setFriction(0), "sheet");
  add("board", fixed(0.5, 0.2), box(0.025, 0.2, 0.5).setRestitution(1), "face");
  const blade = add(
    "blade",
    R.RigidBodyDesc.kinematicVelocityBased().setTranslation(-0.15, 0.03, 0).setLinvel(1, 0, 0),
    box(0.01, 0.03, 0.1).setRestitution(1),
    "edge",
  );
  add(
    "puck",
    dynamic(0, 0.0127).enabledRotations(false, true, false),
    R.ColliderDesc.cylinder(0.0127, 0.0381).setRestitution(1).setMass(0.17).setFriction(0),
    "rubber",
  );
  const clock = start();
  const hits = [];
  let supported = false;
  for (let i = 0; i < 400; i++) {
    if (i === 65) blade.setLinvel(vec(0), true);
    const frame = clock.advance();
    for (const c of frame.contacts) {
      if (pair(c) === "ice/puck") supported ||= c.patches.some((p) => p.impulse > 0);
      else if (c.phase === "begin" && c.b.body === "puck") hits.push(c.a.body);
    }
    assert.ok(frame.bodies.at(-1).position.x < 0.5);
    if (hits.length === 3) break;
  }
  assert.ok(supported);
  assert.deepEqual(hits, ["blade", "board", "blade"]);
});

test("reject hidden bodies, duplicate clocks, topology changes and changed timesteps", (t) => {
  const { world, add, bodies, start } = arena(t);
  const body = add("one", dynamic(0, 1), box(1, 1, 1), "a");
  assert.throws(() => createWorldStepper({ world, bodies: [], stepsPerTick: 1 }), /registered/);
  bodies.push(bodies[0]);
  assert.throws(start, /unique/);
  bodies.pop();
  const clock = start();
  assert.throws(start, /clock/);
  const dt = world.timestep;
  world.timestep = dt * 2;
  assert.throws(clock.advance, /clock/);
  world.timestep = dt;
  world.removeRigidBody(body);
  assert.throws(clock.advance, /registered/);
  clock.close();
  assert.throws(clock.read, /closed/);
});

test("restoring on an active contact retains the clock, velocities and contact phase", (t) => {
  const { add, start } = arena(t);
  add("floor", fixed(0, -0.1), box(4, 0.1, 2), "court");
  add("foot", dynamic(0, 0.05).setLinvel(0.5, 0, 0), box(0.07, 0.05, 0.06).setMass(1), "sole");
  const clock = start();
  for (let i = 0; i < 15; i++) clock.advance();
  const frame = clock.read();
  assert.equal(frame.contacts[0].phase, "persist");
  const restore = clock.checkpoint();
  const expected = Array.from({ length: 24 }, () => clock.advance());
  for (let i = 0; i < 2; i++) {
    const fork = restore();
    try {
      assert.deepEqual(fork.clock.read(), frame);
      for (const next of expected) assert.deepEqual(fork.clock.advance(), next);
    } finally {
      fork.clock.close();
      fork.world.free();
    }
  }
});

test("two upright cores approaching third share one response and keep moving after impact", (t) => {
  // Reduced Legends 233-83, tick 155. Previous 100 ms give estimated velocities.
  // This isolates rigid contact. It does not reconstruct the fall or the soft tissue spring.
  function run(track, offset = 0) {
    const { world, add, bodies } = arena(t, 0);
    world.timestep = 0.001;
    function player(id, x, z, vx, vz) {
      add(
        id,
        R.RigidBodyDesc.dynamic()
          .setTranslation(x, 0, z)
          .setLinvel(vx, 0, vz)
          .enabledTranslations(true, false, true)
          .lockRotations()
          .setCanSleep(false),
        R.ColliderDesc.ball(0.155).setMass(84).setFriction(0.3),
        "core",
      );
    }
    player("H4", -19.36, -20.09 + offset, 3, 2.4);
    player("A8", -18.49, -20.3, -6.1, 6.1);
    const clock = track ? createWorldStepper({ world, bodies, stepsPerTick: 20 }) : undefined;
    const path = [];
    let begins = 0,
      impulse = 0;
    for (let step = 1; step <= 140; step++) {
      if (!clock) world.step();
      else {
        const frame = clock.advance();
        assert.equal(frame.step, step);
        for (const contact of frame.contacts) {
          assert.equal(pair(contact), "A8/H4");
          if (contact.phase === "begin") begins++;
          for (const patch of contact.patches) impulse += patch.impulse;
        }
      }
      path.push(bodies.map(({ body }) => [body.translation(), body.linvel()]));
    }
    if (clock) {
      assert.equal(begins, offset ? 0 : 1);
      assert.equal(impulse > 0, !offset);
      const [[, h], [, a]] = path.at(-1);
      assert.ok(Math.abs(h.x + a.x + 3.1) < 0.0001 && Math.abs(h.z + a.z - 8.5) < 0.0001);
      if (!offset) assert.ok(h.x < 3 && a.x > -6.1);
    }
    return path;
  }
  assert.deepEqual(run(true), run(false));
  assert.deepEqual(run(true, 2), run(false, 2));
});

test("a rotated capsule above a large floor cannot start a contact in either order", (t) => {
  // Legends 233-83 reconstruction, step 1941. One order returned a negative gap
  // between points 29 m apart. The other returned a positive gap at prediction 0.
  for (const id of ["a", "z"]) {
    const { add, start } = arena(t, 0);
    add(
      "floor",
      R.RigidBodyDesc.fixed().setTranslation(-19.074064254760742, -0.5, -19.397354),
      box(30, 0.5, 30),
      "top",
    );
    const q = {
      x: -0.6240473985671997,
      y: -0.5046258568763733,
      z: -0.3269929885864258,
      w: 0.49899226427078247,
    };
    const y = 0.11670548468828201,
      half = 0.0671732947230339,
      radius = 0.11594346165657043;
    const bottom = y - radius - half * Math.abs(1 - 2 * (q.x ** 2 + q.z ** 2));
    assert.ok(bottom > 0.00027 && bottom < 0.00028);
    const link = add(
      id,
      R.RigidBodyDesc.dynamic()
        .setTranslation(-18.065229415893555, y, -18.529680252075195)
        .setRotation(q),
      R.ColliderDesc.capsule(half, radius),
      "pelvis",
    );
    const clock = start();
    const frame = clock.advance();
    assert.equal(frame.contacts.length, 0, id);
    assert.deepEqual(clock.advance().contacts, []);
    link.setLinvel(vec(0, -1), true);
    const landed = Array.from({ length: 4 }, () => clock.advance()).flatMap((f) => f.contacts);
    assert.equal(landed.filter((c) => c.phase === "begin").length, 1);
    assert.ok(landed.some((c) => c.patches.some((p) => p.impulse > 0)));
  }
});

test("unreliable geometry never erases load or fabricates touching on restore", (t) => {
  const { add, start } = arena(t);
  const foot = add("foot", dynamic(0, 0.05), box(0.07, 0.05, 0.06), "sole");
  add("ground", fixed(0, -0.1), box(4, 0.1, 2), "floor");
  const clock = start();
  const collider = foot.collider(0);
  t.mock.method(collider, "contactCollider", () => ({
    point1: vec(0),
    point2: vec(0.01),
    normal1: vec(0, -1),
    distance: -0.01,
  }));
  const frame = clock.advance();
  assert.ok(frame.contacts[0].patches.some((p) => p.impulse > 0));
  assert.equal(frame.contacts[0].touching, null);
  assert.deepEqual(frame.unverified, [
    { a: { body: "foot", part: "sole" }, b: { body: "ground", part: "floor" } },
  ]);
  const restore = clock.checkpoint();
  frame.unverified[0].a.body = "changed";
  const copy = restore();
  try {
    assert.deepEqual(copy.clock.read(), clock.read());
    const next = copy.clock.advance();
    assert.equal(next.contacts[0].phase, "persist");
    assert.ok(next.contacts[0].touching);
    assert.deepEqual(next.unverified, []);
  } finally {
    copy.clock.close();
    copy.world.free();
  }
});
