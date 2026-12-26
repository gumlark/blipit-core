# BlipIt components

The static entry exports renderBrand, renderSportCard and themeTokens. Import @gumlark/blipit-components/theme.css for presentation and /brand/mustache.svg, /brand/wordmark.svg and /brand/favicon.svg for family artwork. See [the asset notes](brand/README.md).

With React 18 or 19 import Brand, GameHeader and GameFooter from @gumlark/blipit-components/react. GameHeader accepts a game with id, name, art.wordmark, optional art.crest and theme. Pass ordered items with stable id, label, an icon element and either href or onPress. The first two remain visible on phones. Provide the current section as active. GameFooter accepts version, studio, help, feedback and optional children. Use games' own navigation adapters for unsaved edits, live games and manager decisions.

The game owns themes and assets. A theme can set accent, deep, cream, ink, focus, font, display, radius, logoRatio, logoFit, logoWidth, position and phonePosition. Use trusted art sources and validate destinations. See the workspace tests for interactive examples. GPL-3.0-only.

## Game UI

Use `@gumlark/blipit-components/game` for the Legends and Dynasty shell. Install React, React DOM (tested on 19) and styled-components ^6.3.10 in the game. Wrap it once in GameThemeProvider. The default is legendsTheme. Supply partial nested overrides or call gameTheme(overrides) for an existing ThemeProvider.

```tsx
import { GameThemeProvider, Steps } from "@gumlark/blipit-components/game";

<GameThemeProvider overrides={{ colors: { accentBright: "#55ddff" } }}>
  <Steps steps={["Club", "Roster"]} position={0} label="Team editor" onSelect={openStep} />
</GameThemeProvider>;
```

Import a single module such as `@gumlark/blipit-components/game/Home/index` for lazy routes. Public names and prop types are in the game barrel. Supply the sport crest, stamp, hero picture and screen contents. Use NavigationHeader with real links and guarded callbacks, StudioFooter with version and feedback, HomeHero with leagues undefined while loading or [] when empty, GamesInProgress with one callback per saved game, and LeagueRows for multiple seasons. Use Steps.onBack for prior steps only, onSelect for an editor with unrestricted jumps. Pass the same part.seasonKey for multiple rows of one season in StatTable. Children without a season key default to a season per part.key.

The /react entry remains available for lightweight clients without styled-components. Static clients can load /intro for the canvas renderer and /brand/blipit.svg for the combined family logo without React. See [shared UI decisions](https://github.com/gumlark/blipit-core/blob/main/docs/shared-ui.md).
