export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** World coordinates in metres. Both poses are defined at elapsed time zero. */
export interface SphereCapsuleQuery {
  /** Length of the interval in seconds. */
  duration: number;
  sphere: { position: Vec3; velocity: Vec3; radius: number };
  capsule: {
    /** Endpoints of the axis, excluding the rounded caps. */
    start: Vec3;
    end: Vec3;
    radius: number;
    /** World-space pivot. Defaults to the midpoint of the axis. */
    pivot?: Vec3;
    /** Constant pivot velocity in metres per second. Defaults to zero. */
    velocity?: Vec3;
    /** Constant right-handed world angular velocity in radians per second. */
    angularVelocity?: Vec3;
  };
  /** Maximum relative path length within a first-contact time bracket, in metres. Defaults to 0.00001. */
  tolerance?: number;
  /** Optional bound on positional uncertainty in metres. Affects hit/miss classification only. */
  margin?: number;
}

export interface SweepHit {
  status: "hit";
  /** Elapsed seconds. Nominal first contact lies in [time - timeError, time]. */
  time: number;
  timeError: number;
  /** Point on the capsule surface, in world coordinates. */
  point: Vec3;
  /** Outward unit normal toward the sphere. */
  normal: Vec3;
  /** Instantaneous world velocity of the capsule at point. */
  surfaceVelocity: Vec3;
  /** Signed surface gap in metres. An initial overlap can exceed tolerance. */
  separation: number;
}

export type SweepResult =
  SweepHit | { status: "miss" } | { status: "uncertain"; from: number; to: number };

export interface Physics {
  sweepSphereCapsule(query: SphereCapsuleQuery): SweepResult;
}

/** Loads and initializes Rapier on demand. No world or persistent bodies are created. */
export function loadPhysics(): Promise<Physics>;
export * from "./world.js";
