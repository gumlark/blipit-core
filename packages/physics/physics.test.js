import assert from "node:assert/strict";
import { test } from "node:test";
import { loadPhysics } from "./index.js";

const initial = loadPhysics();
const physics = await initial;
const sweep = physics.sweepSphereCapsule;
const zero = { x: 0, y: 0, z: 0 };
const rates = [50, 120, 480];
const offsets = [0, 0.045, 0.069, 0.07, 0.075];
const r = 0.0368,
  width = 0.033,
  contact = r + width,
  omega = -30 / 0.65;
const vec = (x, y, z) => ({ x, y, z });
function rotating(hz, speed, offset, depth, phase) {
  const t = -0.025 - phase / hz;
  const point = (d) => vec(d * Math.sin(omega * t), 0, d * Math.cos(omega * t));
  return {
    duration: 0.025 - t,
    sphere: {
      position: vec(speed * t, offset, depth + 8 * t),
      velocity: vec(speed, 0, 8),
      radius: r,
    },
    capsule: {
      start: point(0.45),
      end: point(0.85),
      pivot: vec(0, 0, 0),
      angularVelocity: vec(0, omega, 0),
      radius: width,
    },
  };
}
function exactImpact(speed, offset, depth) {
  if (offset > contact) return null;
  let lo = -0.025,
    hi = 0;
  for (let i = 0; i < 52; i++) {
    const t = (lo + hi) / 2,
      x = speed * t,
      z = depth + 8 * t,
      s = Math.sin(omega * t),
      c = Math.cos(omega * t);
    if (
      Math.hypot(x * c - z * s, offset, Math.max(0, Math.abs(x * s + z * c - 0.65) - 0.2)) <=
      contact
    )
      hi = t;
    else lo = t;
  }
  return hi;
}

function line(offset, speed = 38, phase = 0) {
  const axis = (3 + phase) / (speed + 30);
  return {
    duration: axis + 0.003,
    sphere: { position: vec(-phase, offset, -8 * axis), velocity: vec(speed, 0, 8), radius: r },
    capsule: {
      start: vec(3, 0, -0.2),
      end: vec(3, 0, 0.2),
      velocity: vec(-30, 0, 0),
      radius: width,
    },
  };
}

function close(a, b, eps = 1e-10) {
  assert.ok(Math.abs(a - b) <= eps, a + " differs from " + b);
}

function verify(query, exact) {
  const result = sweep(query);
  if (exact === null) {
    assert.equal(result.status, "miss");
    return;
  }
  assert.equal(result.status, "hit");
  const { time, timeError, point, normal, separation } = result;
  assert.ok(time >= 0 && time <= query.duration && timeError >= 0);
  assert.ok(time - timeError <= exact + 1e-12 && time >= exact - 1e-12);
  assert.ok(timeError < 1e-6);
  assert.ok(separation <= 0 && separation >= -(query.tolerance ?? 1e-5));
  close(Math.hypot(normal.x, normal.y, normal.z), 1);
  for (const k of ["x", "y", "z"]) {
    close(
      point[k] + normal[k] * (query.sphere.radius + separation),
      query.sphere.position[k] + query.sphere.velocity[k] * time,
    );
  }
  return result;
}

test("one lazy initialization, independent queries and replay", async () => {
  assert.equal(loadPhysics(), initial);
  assert.equal(await loadPhysics(), physics);
  const q = rotating(50, 49, 0.069, 0.84, 0.375);
  const copy = structuredClone(q);
  const result = sweep(q);
  assert.equal(result.status, "hit");
  sweep(line(0.07));
  assert.deepEqual(sweep(q), result);
  assert.deepEqual(q, copy);
});

test("translating capsule across 480 phases and offsets", () => {
  for (const hz of rates)
    for (const speed of [38, 49])
      for (const offset of offsets)
        for (let i = 0; i < 16; i++) {
          const closing = speed + 30;
          const shift = (closing * i) / 16 / hz;
          const query = line(offset, speed, shift);
          const exact =
            offset > contact ? null : (3 + shift - Math.sqrt(contact ** 2 - offset ** 2)) / closing;
          const result = verify(query, exact);
          if (!result) continue;
          close(result.surfaceVelocity.x, -30);
          close(Math.hypot(result.point.x - 3 + 30 * result.time, result.point.y), width);
          close(result.normal.z, 0);
        }
});

test("rotating capsule across 1,440 phases, offsets and positions along the axis", () => {
  for (const hz of rates)
    for (const speed of [38, 49])
      for (const offset of offsets)
        for (const depth of [0.46, 0.65, 0.84]) {
          const exact = exactImpact(speed, offset, depth);
          for (let i = 0; i < 16; i++) {
            const query = rotating(hz, speed, offset, depth, i / 16);
            const t0 = -0.025 - i / 16 / hz;
            const result = verify(query, exact === null ? null : exact - t0);
            if (!result) continue;
            const { point, surfaceVelocity: v, time } = result;
            const angle = omega * (t0 + time);
            const axis = point.x * Math.sin(angle) + point.z * Math.cos(angle);
            const cap = Math.max(0, Math.abs(axis - 0.65) - 0.2);
            close(
              Math.hypot(point.x * Math.cos(angle) - point.z * Math.sin(angle), point.y, cap),
              width,
            );
            close(v.x, omega * point.z);
            close(v.y, 0);
            close(v.z, -omega * point.x);
          }
        }
});

test("arbitrary orientation and a translating pivot give the same contact in a moving frame", () => {
  const q = rotating(120, 38, 0.045, 0.46, 0.25);
  const base = sweep(q);
  assert.equal(base.status, "hit");
  const shift = vec(3, 1, -5);
  const drift = vec(-2, 6, 0.3);
  const transform = ({ x, y, z }, delta = zero) =>
    vec(0.6 * z - 0.8 * x + delta.x, 0.8 * z + 0.6 * x + delta.y, y + delta.z);
  const actual = sweep({
    ...q,
    sphere: {
      ...q.sphere,
      position: transform(q.sphere.position, shift),
      velocity: transform(q.sphere.velocity, drift),
    },
    capsule: {
      ...q.capsule,
      start: transform(q.capsule.start, shift),
      end: transform(q.capsule.end, shift),
      pivot: shift,
      velocity: drift,
      angularVelocity: transform(q.capsule.angularVelocity),
    },
  });
  assert.equal(actual.status, "hit");
  close(actual.time, base.time, 2e-7);
  for (const key of ["x", "y", "z"]) {
    close(actual.point[key], transform(base.point, shift)[key] + drift[key] * actual.time, 2e-5);
    close(actual.normal[key], transform(base.normal)[key], 0.0003);
    close(actual.surfaceVelocity[key], transform(base.surfaceVelocity, drift)[key], 0.001);
  }
});

test("a high speed pass can hit only the rounded end or miss it by 1 µm", () => {
  const q = {
    duration: 0.02,
    sphere: { position: vec(-1, 0, 0.24), velocity: vec(100, 0, 0), radius: r },
    capsule: { start: vec(0, 0, -0.2), end: vec(0, 0, 0.2), radius: width },
  };
  const result = verify(q, (1 - Math.sqrt(contact ** 2 - 0.04 ** 2)) / 100);
  close(Math.hypot(result.point.x, result.point.z - 0.2), width);
  assert.ok(result.normal.z > 0);
  q.sphere.position.z = 0.2 + contact + 1e-6;
  verify(q, null);
  q.capsule.end = q.capsule.start;
  q.sphere.position.z = -0.2;
  verify(q, (1 - contact) / 100);
});

test("exact grazes and input error bands stay distinct from resolved hits and misses", () => {
  for (const offset of [contact - 0.0001, contact, contact + 0.0001]) {
    const result = sweep({ ...line(offset), margin: 0.0002 });
    assert.equal(result.status, "uncertain");
  }
  assert.equal(sweep(line(contact)).status, "uncertain");
  assert.equal(sweep({ ...line(0.07), margin: 0.00005 }).status, "miss");
  assert.equal(sweep({ ...line(0.069), margin: 0.00005 }).status, "hit");
  assert.equal(sweep({ ...line(0.069), tolerance: 1e-16 }).status, "uncertain");
});

test("initial overlaps, stationary shapes and degenerate contact normals", () => {
  const q = {
    duration: 0.01,
    sphere: { position: vec(0.04, 0, 0), velocity: zero, radius: r },
    capsule: { start: vec(0, -1, 0), end: vec(0, 1, 0), radius: width },
  };
  const result = sweep(q);
  assert.equal(result.status, "hit");
  assert.equal(result.time, 0);
  assert.equal(result.timeError, 0);
  close(result.separation, 0.04 - contact);
  q.sphere.position = zero;
  assert.equal(sweep(q).status, "uncertain");
  q.sphere.position = vec(1, 0, 0);
  assert.equal(sweep(q).status, "miss");
});

test("malformed and unbounded inputs cannot produce a hit", () => {
  const q = line(0);
  for (const bad of [
    { ...q, duration: 0 },
    { ...q, margin: -1 },
    { ...q, tolerance: NaN },
    { ...q, sphere: { ...q.sphere, radius: 0 } },
    { ...q, capsule: { ...q.capsule, angularVelocity: vec(Infinity, 0, 0) } },
  ])
    assert.throws(() => sweep(bad), RangeError);
  assert.equal(
    sweep({ ...q, capsule: { ...q.capsule, angularVelocity: vec(1e12, 0, 0) } }).status,
    "uncertain",
  );
});
test("a full rotation still finds first contact when both endpoint poses match", () => {
  const rate = (2 * Math.PI) / 0.05;
  const query = {
    duration: 0.05,
    sphere: { position: vec(0, 0.6, 0), velocity: zero, radius: r },
    capsule: {
      start: vec(0.4, 0, 0),
      end: vec(0.8, 0, 0),
      pivot: zero,
      angularVelocity: vec(0, 0, rate),
      radius: width,
    },
  };
  verify(query, Math.acos(contact / 0.6) / rate);
});

test("a chord crossing the capsule is not contact when the actual arc clears it", () => {
  const tip = vec(0.6 * Math.cos(-0.15), 0.6 * Math.sin(-0.15), 0);
  const query = {
    duration: 0.01,
    sphere: { position: vec(0.6 + contact + 1e-6, 0, 0), velocity: zero, radius: r },
    capsule: { start: tip, end: tip, pivot: zero, angularVelocity: vec(0, 0, 30), radius: width },
  };
  verify(query, null);
  assert.equal(sweep({ ...query, margin: 2e-6 }).status, "uncertain");
});
