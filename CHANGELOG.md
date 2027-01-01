## 0.15.1 (2027-01-01)

### 🩹 Fixes

- include phone safe area padding when measuring sticky navigation ([#31](https://github.com/gumlark/blipit-core/pull/31))
- settle a pending page after profile renewal or denial ([#38](https://github.com/gumlark/blipit-core/pull/38))

### Changes

- Cover published Components UI in Storybook and check the directory against exports ([#36](https://github.com/gumlark/blipit-core/pull/36))

## 0.15.0 (2027-01-01)

### Changes

- Share the staging banner between Legends and Bench Boss Hockey ([#33](https://github.com/gumlark/blipit-core/pull/33))

## 0.14.0 (2027-01-01)

### Changes

- Note that npm shows the publishing account's email address ([11b9205](https://github.com/gumlark/blipit-core/commit/11b9205))
- Rename the hockey game to Bench Boss Hockey in the directory ([2972f6f](https://github.com/gumlark/blipit-core/commit/2972f6f))
- Share sports consent controls and guarded visits for Bench Boss Hockey ([#32](https://github.com/gumlark/blipit-core/pull/32))

## 0.13.2 (2026-12-31)

### Changes

- Run package-specific Node and Vitest suites through Nx ([#23](https://github.com/gumlark/blipit-core/pull/23))
- Share Walt and Jim references and move baseball recording tools into Core ([#27](https://github.com/gumlark/blipit-core/pull/27))
- Preserve eligible offline events during browser clearance ([#28](https://github.com/gumlark/blipit-core/pull/28))

## 0.13.1 (2026-12-31)

### Release verification

This patch brings the voices module into the same GitHub Actions publishing workflow as the other six packages. It contains the same code as 0.13.0. No changes to game code or saved audio are required. The three baseball recording packs are versioned separately.

## 0.13.0 (2026-12-31)

### Changes

- Use local Nx for Core workspace builds and affected checks ([#19](https://github.com/gumlark/blipit-core/pull/19))
- Cut a release through a reviewed shared version PR ([#20](https://github.com/gumlark/blipit-core/pull/20))
- Prepare shared versions and changelogs with Nx Release ([#22](https://github.com/gumlark/blipit-core/pull/22))
- Add the shared announcer player and baseball pack tooling ([#16](https://github.com/gumlark/blipit-core/pull/16))
- Add opt-in offline delivery for approved game events ([#21](https://github.com/gumlark/blipit-core/pull/21))
- Include voices in Nx Release and validate baseball packs separately ([#24](https://github.com/gumlark/blipit-core/pull/24))

### Using this release

- Install `@gumlark/blipit-voices@0.13.0` for the shared player. Baseball recordings are versioned separately. Install `@gumlark/blipit-voices-baseball`, `@gumlark/blipit-voices-baseball-names` and `@gumlark/blipit-voices-baseball-extra` at 1.0.0 for the full set. Keep the existing audio URLs to preserve saved recordings.
- Import `createOfflineQueue` from `@gumlark/blipit-core/offline` to opt in. Upgrading alone does not enable event delivery or require installing an analytics SDK.
