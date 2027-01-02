# One physical world per play

## Context

A player's contact with another player changes both movements. A later fall, grip change or turn has to start with those velocities and poses. Replaying a planned run after a collision can skip a bag. Replaying a swing after a hit can erase recoil. A camera change must have no effect on either outcome.

## Decision

Core offers a fixed-step clock over a host-supplied Rapier world. Keep the same bodies, joints and collision geometry throughout the interaction. Animate targets for the physical controls. Sample the solved bodies for display. Retain the world across changes to intent, play phase, possession, camera and simulation speed. The sport owns controller forces, rules, strategy, inputs, saves, rendering and the lifetime of the world.

Each game chooses an integer number of physics steps per decision tick, a timestep and a pinned engine build. Use one clock even if a sport also needs swept tests to refine the moment of impact within a step. Both ends of the interaction must receive their physical response once. Give the ball or puck one ID across flight, capture and release. Preserve hand anchors, inertia, velocities and angular momentum through changes of grip. Hold equipment with constraints. Release the constraint while keeping the object in motion.

Keep all reachable stadium surfaces, participants and loose equipment in the world. Static geometry can be fixed. Sleeping and collision filtering may reduce work if they preserve response when contact becomes possible. Camera distance can reduce drawing cost. No change to the active physics set may depend on visibility.

## Alternatives

- Independent temporary worlds can answer isolated queries cheaply. They require explicit state transfer at every boundary and lose shared contact history.
- One continuously stepped world for every visual object, including crowds and decoration, increases mobile cost without improving play. Only objects that can affect play need physical representation.

## First integrations

| Owner                          | Continuous action                                                                          | Evidence needed                                                                                                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Legends runners and collisions | Saved 233-83, approach, contact at tick 159, recovery at 269, third at 300 and home at 478 | Film and measure both players in the same view. Track real shoe, palm, glove, dirt and raised base. Check for player overlap, unloaded hovering and accelerated route rejoin. Legacy records lack limb poses. |
| Fielding                       | 188 pitch 283 and 63 pitch 216                                                             | One reciprocal impact. Follow the same player through recovery and receipt. Separate glove contact, control, exchange, release and next possession.                                                           |
| Swing and player rig           | Middle pitch from both sides in practice and a seated game                                 | Show grip stability, stance differences, contact, recoil, hand release and loose bat on one clock. Test a clean miss and a take.                                                                              |
| Bench Boss                     | Blade, puck, boards, return, next stride                                                   | Keep roster identity independent of line changes. Convert rink units and handedness at the boundary. Use the real ice surface and puck dimensions.                                                            |

The included tests isolate mechanisms. They do not reproduce complete plays or certify full-body support. The two upright bodies start near the positions recorded at tick 155 of 233-83 with estimated velocities. The contact test deliberately excludes the soft layer and limb joints.

## Validation before a game switches

1. Within a pinned build, compare watched, skipped, capture-off, chunked and restored runs. Verify body IDs, ordered contact facts, possession, next state, calls, random draw order and scores. Replay seeks read recorded frames only.
2. Preserve old saves and use an explicit legacy playback path when the record has no solved poses. Never fabricate measured support. Version outcome changes, review migrations, and report the first divergence against older builds. Separate the 95 selected relay cases from calibration.
3. Keep rules outside Core. Verify physical control and timing before awarding a catch or tag. An impulse, geometric overlap and sustained load mean different things.
4. Measure time, allocations, replay size and battery impact on real devices. Address missed fast contacts, sleeping contact caches, variable build results and the cost of copying every body before enabling this in a game.

The prototype has fixed body and collider membership and supports rigid solids. The host retains joint and controller semantics. A game must supply its own deterministic input and attachment history and save version. The in-memory checkpoint is for testing and branching within a single build.
