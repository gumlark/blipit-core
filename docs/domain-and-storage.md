# Shared data model and rules

Proposal for the next data work. No database or save-format change ships with the component release. Keep portable progress envelopes and handoff in @gumlark/blipit-core/progress.

## Align on Legends collections

[Legends](https://github.com/gumlark/blipit-legends/blob/40d6f30aa/src/storage/db.ts) has 13 RxDB collections with a live upgrade and recovery path. [Dynasty](https://github.com/gumlark/blipit-dynasty/blob/4d625d31504892d22e6db570aab21e0b3b44f9ae/src/store.ts) stores versioned JSON records in one collection, including an array of teams. Editing separate clubs in two tabs can overwrite that array.

Use the same logical collections across games. For prelaunch hockey, implement the target layout directly on a fresh store. No hockey conversion patch is planned. Never reset a database implicitly. Preserve Legends' existing database, upgrades and historical formats.

- Keep a record per team, a stable player identity and separate ordered memberships. Scope team-local IDs to avoid collisions. Preserve replacements, transfers and existing identity formulas. Keep line, goalie, batting and pitching assignments in the sport adapter.
- Pin immutable roster revisions to seasons. Keep season state, fixtures, final results, resumable games and career history accessible by stable ID. Provide indexed queries for team and player history. Commit the final score, bracket advancement and champion together or derive rebuildable projections from a single authoritative revision. Replaying a result must be idempotent.
- Start with a typed @gumlark/blipit-storage package for those repository contracts, snapshot-before-queue, per-key serialization, error and conflict reporting, pending versus durable saves, optional locks and queue recovery. Re-read and validate the expected revision before writing. A tab-local queue cannot guard another tab. Hosts still validate imports, reconcile concurrent edits and decide when to checkpoint. Keep pending manager decisions and game claims in the game.

## Share league operations without hardcoding a points system

Propose a dependency-free @gumlark/blipit-domain with teams, schedule, standings and career subpaths. Start with shared fixtures and app adapters. Legends currently prohibits external dependencies inside packages/league. Review any narrow dependency change separately.

- Compare normalized team fingerprints, identity and uniqueness, reorder and division swaps. Preserve each sport's seed, venues, player signatures, roster size and day indexing. Group career records by player and game once, preserving unknown phases.
- Store sport, competition mode, ruleset version and format on each season independently of database version. Keep the original rules for existing seasons. Select eligible completed fixtures, group them and accumulate rows with a supplied sport policy. Let the policy rank whole tied groups and explain the result. Expose columns from the policy. Keep qualification and bracket seeding separate from ranking. Support standings only, standings plus playoffs and knockout only.
- [Baseball](https://github.com/gumlark/blipit-legends/tree/40d6f30aa/packages/league/src/seasons) counts a tie as half a win. Version 3 and later re-evaluate head-to-head when tied groups narrow, followed by run differential and stable IDs.
- [Hockey](https://github.com/gumlark/blipit-dynasty/blob/4d625d31504892d22e6db570aab21e0b3b44f9ae/packages/league/src/season.ts) awards two points for a win and one for an overtime or shootout loss unless forfeited. Break ties by fewer games, regulation wins, wins excluding shootouts, total wins, goal difference, goals scored and a seeded draw. Both sports exclude playoffs from regular standings. Other sports can supply a 3–1–0 table or no standings at all.

## Acceptance

Compare old and new Legends reads against existing fixtures before changing a writer. Exercise quota, interrupted writes, unreadable and unsupported versions, duplicate imports, two tabs editing distinct and identical clubs, deleted seasons, repeated finals, partial schedules, historical teams, changed rosters, pending decisions and exactly-once career recovery. Test old and current rules, multi-team ties, division winners, overtime, shootouts, forfeits, an artificial 3–1–0 competition and knockout play. Preserve fixture order, seeds, frozen player identities, results and resumed games.
