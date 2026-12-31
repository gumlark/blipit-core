# Local Nx checks

Run `npm ci --ignore-scripts` on Node 24. npm still links the workspaces. The pinned Nx CLI schedules local tasks with two workers. It uses no remote cache. No global CLI, account or access token is needed.

- `npm run build` builds Core, Components and TV. Each owns its dist tree. Core copies Components source assets before compiling PostHog. The two builds can run independently.
- `npm run typecheck` checks four package projects and runs the shared consumer type test after Core has built its declarations.
- `npm run affected -- --base=origin/main --head=HEAD` runs the available build, typecheck, test and smoke targets for a committed change. Omit head to include local edits. Try `npm run affected -- --files=packages/components/theme.css` to exercise both Components and Core. Physics has a Node test and Saves has a focused file smoke test. Shared suites still need the full gate.
- `npm run check`, `npm run test:install` and `npm run test:browser` remain required. Use them when history is shallow, the base is uncertain or a change spans packages. CI always runs all three. Browser, archive, release and approval actions are never cached.

## Maintaining the graph

npm manifests supply the projects. Use [explicit dependencies](https://nx.dev/docs/reference/project-configuration) for reads that npm cannot see. Config supplies presets for the four TypeScript projects. Config ships JSON files, so keep project metadata out of its directory. Core also depends on Components for CSS, declarations and brand assets. Saves stands alone.

Keep [cache inputs](https://nx.dev/docs/reference/inputs) aligned with the files a task reads. The keys include project and upstream files, shared scripts and tests, manifests, lockfile, Node version and platform. Git ignores generated files. Use `npm run build -- --skip-nx-cache` to rebuild from source. A new runner starts cold and pays the CLI startup cost. Repeated builds, including Storybook during one CI job, can restore the local outputs.

A private workspace can supply build, typecheck and test scripts in its own package.json. Declare `private: true`, keep generated files in dist and list any implicit dependencies. The full test run includes workspace tests alongside the root suites. Only the six reviewed public packages enter the clean consumer installation and release artifact. Test private imports separately.

## Test migration plan

Move single-package Node and Vitest suites beside their owning packages and run them through the Nx test target. Use one Vitest worker per package to stay within the two-worker Nx limit. Keep tests uncached and build required outputs before running them. Preserve the combined unit command.

Keep the cross-package game, boundary and tooltip checks, archive policies and release simulation in the root suite. Always run that suite in CI, along with fresh consumer installation, Storybook, browser and accessibility checks. Compare test inventories and run focused affected selections before review.
