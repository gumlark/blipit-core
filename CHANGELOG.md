## 0.13.1 (2026-12-31)

### Changes

- Share sport themes, portable backup envelopes and origin-checked handoffs ([d5de109](https://github.com/gumlark/blipit-core/commit/d5de109))
- Render sport cards and brand lockups from artwork and theme tokens ([d363aa1](https://github.com/gumlark/blipit-core/commit/d363aa1))
- Share themed TV controls, BlipIt identity and TypeScript, ESLint and Prettier presets ([ae83e51](https://github.com/gumlark/blipit-core/commit/ae83e51))
- Organize workspaces and share BlipIt quality gates, browser tests and package checks ([0c0797c](https://github.com/gumlark/blipit-core/commit/0c0797c))
- Ship shared UI in @gumlark/blipit-components and retain the Core compatibility API ([a2a7ee5](https://github.com/gumlark/blipit-core/commit/a2a7ee5))
- Use Node 24 actions with explicit dependency cache control ([5f5b993](https://github.com/gumlark/blipit-core/commit/5f5b993))
- Share Legends game components, sport themes and broadcast controls in 0.5.0 ([#1](https://github.com/gumlark/blipit-core/pull/1))
- Wrap league wizard steps at 200% text on 320px phones in 0.5.1 ([#2](https://github.com/gumlark/blipit-core/pull/2))
- Publish the BlipIt Storybook guide on GitHub Pages ([#3](https://github.com/gumlark/blipit-core/pull/3))
- Build and release five BlipIt packages with shared help, editor controls and binary backups ([#4](https://github.com/gumlark/blipit-core/pull/4))
- Share the offline board catalog across BlipIt sports ([#5](https://github.com/gumlark/blipit-core/pull/5))
- Share routed league setup, accessible editor tabs and roster controls ([#6](https://github.com/gumlark/blipit-core/pull/6))
- Reflow player fields when the editor text size doubles ([#7](https://github.com/gumlark/blipit-core/pull/7))
- Share validated analytics events across games and the sport directory ([#8](https://github.com/gumlark/blipit-core/pull/8))
- Compare baseball and hockey collision engines with a repeatable bat test ([#9](https://github.com/gumlark/blipit-core/pull/9))
- Add opt-in Rapier contacts for moving and rotating equipment ([#10](https://github.com/gumlark/blipit-core/pull/10))
- Add opt-in PostHog SDK delivery and prepare BlipIt 0.10.0 ([#11](https://github.com/gumlark/blipit-core/pull/11))
- Prevent SDK retries from resending metrics after opt-out ([#12](https://github.com/gumlark/blipit-core/pull/12))
- Allow named dead clicks and safe Web Vitals attribution ([#13](https://github.com/gumlark/blipit-core/pull/13))
- Prepare the first npm release (0.11.1) and the publish workflow ([#14](https://github.com/gumlark/blipit-core/pull/14))
- Allow consented browser profiles through the filtered SDK client ([#17](https://github.com/gumlark/blipit-core/pull/17))
- Prepare all six BlipIt packages for 0.12.0 ([#18](https://github.com/gumlark/blipit-core/pull/18))
- Use local Nx for Core workspace builds and affected checks ([#19](https://github.com/gumlark/blipit-core/pull/19))
- Cut a release through a reviewed shared version PR ([#20](https://github.com/gumlark/blipit-core/pull/20))
- Prepare shared versions and changelogs with Nx Release ([#22](https://github.com/gumlark/blipit-core/pull/22))
- Add the shared announcer player and baseball pack tooling ([#16](https://github.com/gumlark/blipit-core/pull/16))
- Add opt-in offline delivery for approved game events ([#21](https://github.com/gumlark/blipit-core/pull/21))
- Include voices in Nx Release and validate baseball packs separately ([#24](https://github.com/gumlark/blipit-core/pull/24))
- Prepare BlipIt 0.13.0 ([#25](https://github.com/gumlark/blipit-core/pull/25))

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
