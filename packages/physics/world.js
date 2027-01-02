/** @import { WorldBody, WorldFrame, WorldContact, ContactPatch, ContactSurface } from "./index.js" */
/** @import { World, Collider } from "@dimforge/rapier3d-compat" */
/** @typedef {{ collider: Collider, surface: ContactSurface, order: number }} Part */

/** @type {WeakSet<World>} */
const claimed = new WeakSet();

/** @param {World} world @param {readonly WorldBody[]} bodies */
function bind(world, bodies) {
  /** @type {Map<number, Part>} */
  const parts = new Map();
  const ids = new Set();
  const links = new Set();
  for (const { id, body, parts: names } of bodies) {
    if (
      typeof id !== "string" ||
      !id ||
      ids.has(id) ||
      links.has(body) ||
      world.getRigidBody(body.handle) !== body
    )
      throw new Error("Expected unique named bodies from this world");
    ids.add(id);
    links.add(body);
    if (body.numColliders() !== names.length || new Set(names).size !== names.length)
      throw new Error("Each collider needs its own name on " + id);
    names.forEach((part, i) => {
      const collider = body.collider(i);
      if (typeof part !== "string" || !part || collider.isSensor())
        throw new Error("Expected named solid colliders");
      parts.set(collider.handle, { collider, surface: { body: id, part }, order: parts.size });
    });
  }
  return parts;
}

/** Read the actual manifold. A predicted gap without a response is not a touch.
 * @param {World} world @param {Collider} a @param {Collider} b */
function patchesOf(world, a, b) {
  /** @type {ContactPatch[]} */
  const patches = [];
  world.contactPair(a, b, (m, flipped) => {
    let gap = Infinity;
    let impulse = 0;
    const samples = [];
    for (let i = 0; i < m.numContacts(); i++) {
      gap = Math.min(gap, m.contactDist(i));
      const normalImpulse = m.contactImpulse(i);
      impulse += normalImpulse;
      const first = m.localContactPoint1(i);
      const second = m.localContactPoint2(i);
      const aPoint = flipped ? second : first;
      const bPoint = flipped ? first : second;
      samples.push({
        localA: aPoint ? { ...aPoint } : null,
        localB: bPoint ? { ...bPoint } : null,
        normalImpulse,
        tangentImpulseX: m.contactTangentImpulseX(i),
        tangentImpulseY: m.contactTangentImpulseY(i),
      });
    }
    if (m.numContacts() === 0) return;
    const points = [];
    for (let i = 0; i < m.numSolverContacts(); i++) {
      const point = m.solverContactPoint(i);
      if (point) points.push({ ...point });
    }
    const { x, y, z } = m.normal();
    const normal = flipped ? { x: -x, y: -y, z: -z } : { x, y, z };
    patches.push({ normal, impulse, manifoldGap: gap, points, samples });
  });
  return patches;
}

/** A signed gap must carry the first surface point to the second along its normal.
 * Rapier can return inconsistent points near a large flat face. Allow for float32
 * roundoff in world space, without ever converting a positive gap into a touch.
 * @param {NonNullable<ReturnType<Collider["contactCollider"]>>} hit */
function consistent(hit) {
  const { point1: a, point2: b, normal1: n, distance: d } = hit;
  const scale = Math.max(
    1,
    Math.abs(a.x),
    Math.abs(a.y),
    Math.abs(a.z),
    Math.abs(b.x),
    Math.abs(b.y),
    Math.abs(b.z),
  );
  const epsilon = 16 * 2 ** -23;
  const error = Math.hypot(b.x - a.x - d * n.x, b.y - a.y - d * n.y, b.z - a.z - d * n.z);
  return (
    Number.isFinite(error) &&
    Math.abs(Math.hypot(n.x, n.y, n.z) - 1) <= epsilon &&
    error <= epsilon * scale
  );
}

/** @param {World} world @param {Map<number, Part>} parts @param {Map<number, WorldContact>} previous */
function collect(world, parts, previous) {
  /** @type {Map<number, WorldContact>} */
  const active = new Map();
  /** @type {Map<number, WorldFrame["unverified"][number]>} */
  const rejected = new Map();
  for (const a of parts.values()) {
    // Collect handles first. Don't re-enter Rapier's temporary manifold callbacks.
    /** @type {Part[]} */
    const neighbors = [];
    world.contactPairsWith(a.collider, (collider) => {
      const b = parts.get(collider.handle);
      if (b && a.order < b.order) neighbors.push(b);
    });
    for (const b of neighbors) {
      const patches = patchesOf(world, a.collider, b.collider);
      if (!patches.length) continue;
      const key = a.order * parts.size + b.order;
      // Manifolds cache the initial gap and can have zero load between two impulses.
      // Keep one episode until Rapier drops the manifold. Measure geometry separately.
      let geometry = a.collider.contactCollider(b.collider, 0);
      if (geometry && geometry.distance > 0) geometry = null;
      if (geometry && !consistent(geometry)) {
        rejected.set(key, { a: a.surface, b: b.surface });
        geometry = null;
      }
      if (!previous.has(key) && !geometry && !patches.some((p) => p.impulse > 0)) continue;
      const touching = geometry
        ? {
            pointA: { ...geometry.point1 },
            pointB: { ...geometry.point2 },
            separation: geometry.distance,
          }
        : null;
      active.set(key, {
        a: a.surface,
        b: b.surface,
        patches,
        touching,
        phase: previous.has(key) ? "persist" : "begin",
      });
    }
  }
  const events = new Map(active);
  for (const [key, { a, b }] of previous) {
    if (!active.has(key)) events.set(key, { a, b, phase: "end", touching: null, patches: [] });
  }
  const unverified = [...rejected].sort(([a], [b]) => a - b).map(([, pair]) => pair);
  return {
    active,
    unverified,
    contacts: [...events].sort(([a], [b]) => a - b).map(([, event]) => event),
  };
}

/** @type {typeof import("./index.js").createWorldStepper} */
export function createWorldStepper(options) {
  return open(options);
}

/** @param {Parameters<typeof createWorldStepper>[0]} options
 * @param {{step:number,active:Map<number,WorldContact>,contacts:WorldContact[],unverified:WorldFrame["unverified"]}} [cursor]
 * @returns {import("./index.js").WorldStepper} */
function open({ world, bodies, stepsPerTick }, cursor) {
  const dt = world.timestep;
  if (!Number.isSafeInteger(stepsPerTick) || stepsPerTick < 1 || !Number.isFinite(dt) || dt <= 0)
    throw new RangeError("Invalid physics clock");
  if (claimed.has(world)) throw new Error("World already has a clock");
  const ordered = [...bodies].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const parts = bind(world, ordered);
  const registered = [...parts.values()];
  const links = ordered.map(({ id, body, parts }) => ({ id, body, parts: [...parts] }));
  let step = cursor?.step ?? 0;
  let closed = false;
  /** @type {Map<number, WorldContact>} */
  let active = cursor?.active ?? new Map();
  /** @type {WorldContact[]} */
  let contacts = cursor?.contacts ?? [];
  let unverified = cursor?.unverified ?? [];

  function check() {
    if (closed) throw new Error("World clock closed");
    if (world.timestep !== dt) throw new Error("Physics clock changed");
    if (
      world.bodies.len() !== links.length ||
      world.colliders.len() !== parts.size ||
      links.some(({ body }) => !body.isValid()) ||
      registered.some(({ collider }) => !collider.isValid() || collider.isSensor())
    )
      throw new Error("World bodies and solid colliders must stay registered");
  }
  check();
  claimed.add(world);

  /** @returns {WorldFrame} */
  function frame() {
    return {
      step,
      stepsPerTick,
      dt,
      bodies: links.map(({ id, body }) => ({
        id,
        mass: body.mass(),
        position: { ...body.translation() },
        rotation: { ...body.rotation() },
        centreOfMass: { ...body.worldCom() },
        velocity: { ...body.linvel() },
        spin: { ...body.angvel() },
      })),
      contacts: structuredClone(contacts),
      unverified: structuredClone(unverified),
    };
  }

  return {
    read() {
      check();
      return frame();
    },
    advance() {
      check();
      world.step();
      step++;
      ({ active, contacts, unverified } = collect(world, parts, active));
      return frame();
    },
    checkpoint() {
      check();
      return checkpoint(world, links, stepsPerTick, { step, active, contacts, unverified });
    },
    close() {
      // A closed clock cannot be restarted at step zero on a used world.
      closed = true;
    },
  };
}

/** Keep only solver bytes, name bindings and the last step, never the live world.
 * @param {World} world @param {WorldBody[]} links @param {number} stepsPerTick
 * @param {NonNullable<Parameters<typeof open>[1]>} cursor */
function checkpoint(world, links, stepsPerTick, cursor) {
  const data = world.takeSnapshot();
  const WorldClass = /** @type {typeof World} */ (world.constructor);
  const rows = links.map(({ id, body, parts }) => ({ id, handle: body.handle, parts }));
  return () => {
    const restored = WorldClass.restoreSnapshot(data);
    try {
      const bodies = rows.map(({ id, handle, parts }) => ({
        id,
        body: restored.getRigidBody(handle),
        parts: [...parts],
      }));
      const clock = open({ world: restored, bodies, stepsPerTick }, cursor);
      return { world: restored, bodies, clock };
    } catch (error) {
      restored.free();
      throw error;
    }
  };
}
