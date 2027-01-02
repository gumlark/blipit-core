/** @import { Physics, SphereCapsuleQuery, SweepResult, Vec3 } from "./index.js" */
/** @typedef {typeof import("@dimforge/rapier3d-compat").default} Rapier */
/** @typedef {{ time: number, p: Vec3, gap: number }} Sample */

/** @type {Promise<Physics> | undefined} */
let loading;

export function loadPhysics() {
  // No static Rapier import. Concurrent consumers share one initialization.
  loading ??= import("@dimforge/rapier3d-compat")
    .then(async ({ default: rapier }) => {
      await rapier.init();
      /** @type {Physics} */
      const api = { sweepSphereCapsule: (query) => classify(rapier, query) };
      return Object.freeze(api);
    })
    .catch((error) => {
      loading = undefined;
      throw error;
    });
  return loading;
}

const zero = { x: 0, y: 0, z: 0 };
const identity = { ...zero, w: 1 };
/** @type {(a:Vec3, b:Vec3) => number} */
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
/** @type {(a:Vec3) => number} */
const length = (a) => Math.sqrt(dot(a, a));
/** @type {(a:Vec3, b:Vec3, k?:number) => Vec3} */
const add = (a, b, k = 1) => ({ x: a.x + k * b.x, y: a.y + k * b.y, z: a.z + k * b.z });
/** @type {(a:Vec3, b:Vec3) => Vec3} */
const sub = (a, b) => add(a, b, -1);
/** @type {(a:Vec3) => Vec3} */
const unit = (a) => add(zero, a, 1 / length(a));
/** @type {(a:Vec3, b:Vec3) => Vec3} */
const cross = (a, b) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

/** @param {Vec3} p @param {Vec3} axis @param {number} angle */
function rotate(p, axis, angle) {
  if (angle === 0) return p;
  const c = Math.cos(angle);
  return add(add(add(zero, p, c), cross(axis, p), Math.sin(angle)), axis, dot(axis, p) * (1 - c));
}

/** @param {Vec3} v */
function finite(v) {
  return v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}

/**
 * A position uncertainty of m can change the gap by at most m. A miss
 * must survive expanding the combined radius. A hit must survive shrinking
 * it. Always compute time and surface witnesses on the nominal geometry.
 * @param {Rapier} rapier @param {SphereCapsuleQuery} query @returns {SweepResult}
 */
function classify(rapier, query) {
  const { margin = 0, duration } = query;
  if (!Number.isFinite(margin) || margin < 0) throw new RangeError("Invalid position margin.");
  const result = sweep(rapier, query);
  if (margin === 0 || result.status === "uncertain") return result;
  const radius = query.sphere.radius + query.capsule.radius;
  const adjusted = radius + (result.status === "hit" ? -margin : margin);
  if (
    adjusted > 0 &&
    Number.isFinite(adjusted) &&
    sweep(rapier, query, adjusted / radius).status === result.status
  )
    return result;
  return { status: "uncertain", from: 0, to: duration };
}

/**
 * Move the sphere into the capsule's rotating frame. Its trajectory curves
 * even though both the sphere and pivot move at constant world velocities.
 * @param {Rapier} rapier
 * @param {SphereCapsuleQuery} query
 * @param {number} scale
 * @returns {SweepResult}
 */
function sweep(rapier, { sphere, capsule, duration, tolerance = 1e-5 }, scale = 1) {
  const { start, end, velocity = zero, angularVelocity = zero } = capsule;
  if (
    (capsule.pivot !== undefined && !finite(capsule.pivot)) ||
    ![start, end, velocity, angularVelocity, sphere.position, sphere.velocity].every(finite) ||
    ![duration, tolerance, capsule.radius, sphere.radius].every((v) => Number.isFinite(v) && v > 0)
  ) {
    throw new RangeError("Use finite vectors and positive finite radii, duration and tolerance.");
  }
  const center = add(start, sub(end, start), 0.5);
  const pivot = capsule.pivot ?? center;
  const radius = (sphere.radius + capsule.radius) * scale;
  const half = length(sub(end, start)) * 0.5;
  const rate = length(angularVelocity);
  const axis = rate ? unit(angularVelocity) : zero;
  const rel = sub(sphere.position, pivot);
  const v = sub(sphere.velocity, velocity);
  const offset = sub(center, pivot);
  const distance = Math.max(length(rel), length(add(rel, v, duration)));
  const speed = length(v) + rate * distance;
  const acceleration = rate * (2 * length(v) + rate * distance);
  // Reserve roundoff in local transforms and world-space witness construction.
  const guard =
    128 *
    Number.EPSILON *
    (1 +
      length(pivot) +
      length(offset) +
      half +
      radius +
      distance * (1 + rate * duration) +
      duration * (length(velocity) + speed));
  /** @type {(from:number,to:number)=>SweepResult} */
  const uncertain = (from, to) => ({ status: "uncertain", from, to });
  if (
    !Number.isFinite(guard + acceleration) ||
    !Number.isFinite(Math.fround(radius + distance + half + length(offset))) ||
    guard >= Math.min(tolerance, radius)
  ) {
    return uncertain(0, duration);
  }

  // The Rapier capsule axis is local Y. Use the same basis for the cast
  // and the double-precision distance and support-plane checks.
  const y = half ? unit(sub(end, start)) : { x: 0, y: 1, z: 0 };
  const x = unit(cross(y, Math.abs(y.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 }));
  const z = cross(x, y);
  /** @param {Vec3} p */
  const radial = (p) => ({ x: p.x, y: p.y - Math.max(-half, Math.min(half, p.y)), z: p.z });
  /** @param {number} time @returns {Sample} */
  function sample(time) {
    const r = sub(rotate(add(rel, v, time), axis, -rate * time), offset);
    const p = { x: dot(r, x), y: dot(r, y), z: dot(r, z) };
    return { time, p, gap: length(radial(p)) - radius };
  }

  /** @param {Sample} s @param {number} from @returns {SweepResult} */
  function witness({ time, p, gap }, from) {
    const r = radial(p);
    if (length(r) <= guard) return uncertain(from, time);
    const n = unit(r);
    const normal = rotate(add(add(add(zero, x, n.x), y, n.y), z, n.z), axis, rate * time);
    const point = add(add(sphere.position, sphere.velocity, time), normal, -sphere.radius - gap);
    const lever = sub(point, add(pivot, velocity, time));
    return {
      status: "hit",
      time,
      timeError: time - from,
      normal,
      point,
      surfaceVelocity: add(velocity, cross(angularVelocity, lever)),
      separation: gap,
    };
  }

  const first = sample(0);
  if (first.gap < -guard) return witness(first, 0);
  const ball = new rapier.Ball(sphere.radius * scale);
  const shape = half
    ? new rapier.Capsule(half, capsule.radius * scale)
    : new rapier.Ball(capsule.radius * scale);
  let budget = 512;

  /**
   * Left-first subdivision proves all earlier intervals clear. A chord of a
   * curve with bounded second derivative deviates by at most A * dt² / 8.
   * Reject only when one separating plane clears that entire enlarged chord.
   * @param {Sample} a @param {Sample} b @param {number} depth @param {boolean} cast
   * @returns {SweepResult}
   */
  function search(a, b, depth, cast) {
    const dt = b.time - a.time;
    const error = guard + (acceleration * dt * dt) / 8;
    const d = sub(b.p, a.p);
    const mid = radial(add(a.p, d, 0.5));
    const support = half * Math.abs(mid.y) + (radius + error) * length(mid);
    if (Math.min(dot(mid, a.p), dot(mid, b.p)) > support) return { status: "miss" };
    if (dt * speed <= tolerance && b.gap < -guard) return witness(b, a.time);
    if (--budget <= 0 || depth >= 48 || dt * speed <= guard) {
      // A contact exactly on a split can leave both endpoints outside the
      // strict overlap test. Probe at most one tolerance ahead for a witness.
      const probe = sample(speed ? Math.min(duration, a.time + (0.5 * tolerance) / speed) : a.time);
      if (probe.gap < -guard) return witness(probe, a.time);
      return uncertain(a.time, duration);
    }

    let split = a.time + dt / 2;
    if (cast && error <= radius / 4) {
      // Predict first contact along the chord. Verify it against the arc.
      // A float32 cast can both overshoot a graze and miss a real contact.
      const hit = ball.castShape(a.p, identity, d, shape, zero, identity, zero, 0, 1, true);
      if (hit && hit.time_of_impact >= 0 && hit.time_of_impact <= 1) {
        const u = hit.time_of_impact;
        const n = radial(add(a.p, d, u));
        const approach = -dot(n, d);
        if (approach > 0) {
          // The support plane at Rapier's candidate bounds the earliest
          // possible contact even when the cast's witness time was imprecise.
          const gap = dot(n, a.p) - half * Math.abs(n.y) - radius * length(n);
          const lower = (gap - error * length(n)) / approach;
          if (lower > 1) return { status: "miss" };
          if (lower > 0) a = sample(Math.min(b.time, a.time + lower * dt));
          const upper = Math.min(1, (gap + (error + tolerance * 0.25) * length(n)) / approach);
          const candidate = sample(Math.max(a.time, b.time + (upper - 1) * dt));
          if (candidate.time > a.time && candidate.gap < -guard) b = candidate;
          if ((b.time - a.time) * speed <= tolerance && b.gap < -guard) return witness(b, a.time);
          split = (a.time + b.time) / 2;
        }
      }
      cast = false;
    }
    const m = sample(split);
    const left = search(a, m, depth + 1, cast);
    return left.status === "miss" ? search(m, b, depth + 1, cast) : left;
  }

  return search(first, sample(duration), 0, true);
}
export * from "./world.js";
