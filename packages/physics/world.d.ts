import type { Vec3 } from "./index.js";
import type { RigidBody, World } from "@dimforge/rapier3d-compat";

export interface WorldBody {
  /** Stable ID of one rigid link, unique in this world. */
  id: string;
  body: RigidBody;
  /** Unique names within this link, in body.collider(i) order. */
  parts: readonly string[];
}

export interface BodyFrame {
  id: string;
  mass: number;
  position: Vec3;
  rotation: Vec3 & { w: number };
  centreOfMass: Vec3;
  velocity: Vec3;
  spin: Vec3;
}

export interface ContactSurface {
  body: string;
  part: string;
}

export interface ContactPatch {
  /** World direction from a to b. */
  normal: Vec3;
  /** Total normal impulse in N s. */
  impulse: number;
  /** Smallest cached manifold gap in metres, possibly from an earlier step. */
  manifoldGap: number;
  /** World-space solver points. Solver and geometric contact counts can differ. */
  points: Vec3[];
  /** Local witnesses by shape. Tangent components use Rapier's own manifold basis. */
  samples: {
    localA: Vec3 | null;
    localB: Vec3 | null;
    normalImpulse: number;
    tangentImpulseX: number;
    tangentImpulseY: number;
  }[];
}

export interface WorldContact {
  a: ContactSurface;
  b: ContactSurface;
  /** Solver episode, including unloaded steps before the manifold is dropped. */
  phase: "begin" | "persist" | "end";
  /** Verified end-step overlap. A bounce or an unverified query can leave this null. */
  touching: { pointA: Vec3; pointB: Vec3; separation: number } | null;
  /** Empty on separation. */
  patches: ContactPatch[];
}

export interface WorldFrame {
  /** End of this step in game ticks = step / stepsPerTick. */
  step: number;
  stepsPerTick: number;
  /** Duration of one solver step in seconds. */
  dt: number;
  bodies: BodyFrame[];
  contacts: WorldContact[];
  /** Inconsistent end-step geometry, even for pairs with no contact episode. */
  unverified: { a: ContactSurface; b: ContactSurface }[];
}

export interface WorldStepper {
  /** Copy current state without advancing, including the initial state at step zero. */
  read(): WorldFrame;
  /** Advance one fixed step and copy its result. */
  advance(): WorldFrame;
  /** In-memory physical checkpoint. Each restore creates a new world owned by the caller. */
  checkpoint(): () => { world: World; bodies: WorldBody[]; clock: WorldStepper };
  /** Finish the clock. The caller still owns and frees the world. */
  close(): void;
}

/** Attach once to a fresh, fully populated solid-body world. */
export function createWorldStepper(options: {
  world: World;
  bodies: readonly WorldBody[];
  stepsPerTick: number;
}): WorldStepper;
