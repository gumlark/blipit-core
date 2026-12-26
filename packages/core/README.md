# BlipIt Core

A dependency-free ES module for Gumlark games and the sport selector. Contributions are welcome. Use Node 24 and run `npm ci --ignore-scripts` followed by `npm run check` from a clean checkout.

Install from the public release without a GitHub login or registry token.

```sh
npm install https://github.com/gumlark/blipit-core/releases/download/v0.4.0/gumlark-blipit-core-0.4.0.tgz
```

Import `sports`, `portal` and `transferPair` from `@gumlark/blipit-core`. Opt in to shared palette and focus styles with `@gumlark/blipit-core/theme.css` and a `data-game` attribute. The homepage and each game own their artwork and sport-specific data.

## Portable progress

Use `encodeBackup(game, data)` and `decodeBackup(file, game)` with a stable game ID and JSON-safe data. The v1 envelope records the game, creation time, payload and SHA-256 checksum. It requires Web Crypto and limits the file to 128 MiB. A checksum detects accidental changes. Treat files as untrusted and validate the decoded payload against your own schemas. Keep older readers when introducing a new format.

The original window opens the paired /recover page on a user gesture. A receiver sends ready to its opener. Both sides use `matchesTransfer` with the specific window, exact origin and expected step before acting on a `transferMessage`. Send progress once, then await confirmed after local verification or cancel. Never put player records in a URL, log or analytics. Always offer file backup if either window is unavailable.

## Releases

Bump the package version, test, run `npm pack`, then attach the tarball to the matching GitHub release. Pin the release URL in consumers and commit the lockfile. Keep releases immutable. No registry secrets are needed for public pull requests.

Licensed under GPL-3.0-only. See LICENSE.

## Theming another sport

```js
import { renderSportCard } from "@gumlark/blipit-core";
const card = renderSportCard({
  id: "rally",
  sport: "Tennis",
  name: "Serve & Rally",
  url: "/tennis/",
  art: { crest: "ball.svg", wordmark: "title.svg", scene: "court.webp", phone: "rally.webp" },
  tagline: "Hold your serve.",
  theme: { accent: "#f4ef88", deep: "#1b3326", position: "70% center", logoRatio: "3 / 1" },
});
```

Include the exported theme.css once. Use renderBrand for the same crest and name in a header. Pass trusted artwork and checked destinations from the game's config. Supply a typography stack via font and display, focus and action colors via focus, ink and accent, and optionally adjust radius, phonePosition, logoFit and logoWidth. Use themeTokens(theme) for custom CSS properties in React. Keep visual focus, text contrast and a 44px minimum target when overriding defaults.

For new UI imports use @gumlark/blipit-components. Use @gumlark/blipit-core/progress for data-only imports.
