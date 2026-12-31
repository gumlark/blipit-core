# Nx adoption plan

Keep npm workspaces, the public packages and the shared version. Add a pinned local Nx CLI and use its [project graph](https://nx.dev/docs/reference/project-configuration) for the six workspaces. Model TypeScript presets and the Components assets copied by Core explicitly. Config ships JSON presets, so keep project metadata out of its archive.

Only Core, Components and TV emit files. Give each build sole ownership of its dist tree. Include source, assets, upstream inputs, tooling, lockfile and runtime in [cache keys](https://nx.dev/docs/reference/inputs). Run independent work in parallel with a small worker limit. Measure clean builds and local restoration against the existing serial build. Nx adds install and startup cost and a fresh runner has no warm cache.

Use [affected selection](https://nx.dev/docs/features/ci-features/affected) for local iteration. Shallow CI checkouts and cross-package tests make filtering required checks unsafe. Keep full lint, formatting, type, unit, archive, consumer, browser and accessibility checks. Never cache packaging, release or approval actions. No cloud service or remote cache.

Verify direct, dependent, asset and global changes, clean installs with lifecycle scripts disabled, restoration after deleting outputs and byte equality of all six archives. Prepare version PR automation separately for owner review.
