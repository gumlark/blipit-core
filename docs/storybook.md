# BlipIt Storybook

Use the [public guide](https://gumlark.github.io/blipit-core/) or run `npm ci --ignore-scripts` and `npm run storybook` on Node 24. The first screen links to all packages. Open an example in the sidebar. Adjust Controls, inspect Docs and use the Accessibility panel. For the phone view, resize the canvas or open a story in its own tab.

## Adding a story

Import from the public package entry. Include a working state change, an example of usage, keyboard behavior and a check to perform before shipping. Use fake names and synthetic data. Keep game rules, analytics, save access and external requests out of the fixtures. The game screen uses Gumlark’s own wordmark and gameplay stills from [Legends](https://github.com/gumlark/blipit-legends/tree/40d6f30aa/public/images) under the repository license. The ice color override demonstrates the theme API. It does not replace the hockey app’s palette.

## Review and publishing

Run `npm run check` then `npm run test:browser` with Playwright Chromium installed. The latter builds Storybook and tests the generated site under the repository subpath. Verify rendering, keyboard behavior, touch, axe and text enlargement. The Accessibility panel can help inspect a component interactively. Physical device and screen reader review remain important.

Only the protected main branch can deploy after the quality gate succeeds. The publishing job receives just the Pages artifact and deployment permissions. The game and selector sites are independent. No package publishing, custom domain or service worker is part of this guide.
