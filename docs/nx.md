# Local Nx checks

Run `npm ci --ignore-scripts` on Node 24. npm still links the workspaces. The pinned Nx CLI schedules local tasks with two workers. It uses no remote cache. No global CLI, account or access token is needed.

- `npm run build` builds Core, Components, TV and Voices. Each owns its dist tree. Core copies Components source assets before compiling PostHog. These builds can run independently.
- `npm run typecheck` checks five package projects and runs the shared consumer type test after Core has built its declarations.
- `npm run affected -- --base=origin/main --head=HEAD` runs the available build, typecheck and test targets for a committed change. Omit head to include local edits. Try `npm run affected -- --files=packages/components/theme.css` to exercise both Components and Core. Run the full gate for shared changes.
- `npm run check`, `npm run test:install` and `npm run test:browser` remain required. Use them when history is shallow, the base is uncertain or a change spans packages. CI always runs all three. Browser, archive, release and approval actions are never cached.

## Maintaining the graph

npm manifests supply the projects. Use [explicit dependencies](https://nx.dev/docs/reference/project-configuration) for reads that npm cannot see. Config supplies presets for the five TypeScript projects. Config ships JSON files, so keep project metadata out of its directory. Core also depends on Components for CSS, declarations and brand assets. Saves stands alone.

Keep [cache inputs](https://nx.dev/docs/reference/inputs) aligned with the files a task reads. The keys include project and upstream files, shared scripts and tests, manifests, lockfile, Node version and platform. Git ignores generated files. Use `npm run build -- --skip-nx-cache` to rebuild from source. A new runner starts cold and pays the CLI startup cost. Repeated builds, including Storybook during one CI job, can restore the local outputs.

A private workspace can supply build, typecheck and test scripts in its own package.json. Declare `private: true`, keep generated files in dist and list any implicit dependencies. The full test run includes workspace tests alongside the root suites. Only the seven reviewed public packages enter the clean consumer installation and release artifact. Test private imports separately.

## Running tests

Run `npm test` for all package builds and tests followed by the shared integration suite. Nx builds the required outputs before a project's tests and runs tests uncached. With two concurrent projects and one Vitest worker per project, the UI suites stay within the worker budget. Editing a package test selects its project without invalidating its production build.

- Run `npx nx test @gumlark/blipit-core` for analytics, Core APIs, offline delivery and PostHog. The Components target covers UI and helpers. TV, Physics and Saves run Node tests.
- Run `npx nx test @gumlark/blipit-voices` to build Voices and run its Node and Vitest suites. The tests use fixtures and do not require the separate baseball audio packs.
- Run `npm run test:units` after building for all Vitest files, including the cross-package tooltip checks.
- Run `npm run test:integration` after building for the root Node and Vitest suites. They cover package boundaries, shared game controls, tooltip interactions, archive policy and release preparation. CI runs them on every change, even when affected selection would choose a single package.

Put package-owned Node tests under the package's test directory and Vitest tests under test/units. Keep cross-package tests at the root. When adding a new runner to a package, add it to that package's test target. Physics keeps its existing physics.test.js entry point. Config is checked through its consumers and the boundary suite.
