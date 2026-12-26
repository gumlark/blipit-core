# Stadium and arena boards

Use the board catalog from `@gumlark/blipit-components/boards`. This entry needs only a 2D canvas and Path2D at draw time. It imports no renderer, React, network client or remote artwork. The host supplies the canvas and decides which signs are visible. Keep the catalog in the offline scene bundle. Do not add ad requests, tracking or user information.

```ts
import {
  drawHouseSign,
  HOUSE_SHAPE,
  drawSponsor,
  SPONSORS,
} from "@gumlark/blipit-components/boards";
const height = 160;
drawHouseSign(ctx, "verticopolis", [0, 0, HOUSE_SHAPE.verticopolis * height, height]);
drawSponsor(ctx, SPONSORS[0], [0, height, 800, height]);
```

- The studio artwork promotes Verticopolis, Gumlark and the available space at hello@gumlark.com. Seven variants account for standard, side and muted placements. Match the physical display to HOUSE_SHAPE. The canvas cell may have a different aspect if the host remaps it to that display. Use HOUSE_LABELS for text equivalents in a guide.
- Twelve fictional brands supply their own lettering, lines, colors and optional calm flag. Preserve their ordering for deterministic game seeds. They represent no external endorsements.
- Keep park and arena geometry, texture layout, broadcast timing, lighting, animation, rink and field protection in the game. Avoid obscuring play. Decorative stadium textures need no focus or audio. A standalone preview needs a text alternative.

## Credits

The source is [Baseball Legends at a5deb34](https://github.com/gumlark/blipit-legends/tree/a5deb3430612d8e3c5ae40afe8b7a6f97271d72e/packages/scene3d/src/renderer/ballpark), houseSigns.ts and signs.ts. The [Legends asset ledger](https://github.com/gumlark/blipit-legends/blob/a5deb3430612d8e3c5ae40afe8b7a6f97271d72e/docs/broadcast/assets.md) records the owner’s Verticopolis skyline and colors drawn from the MIT project, and the Gumlark logo with Bricolage Grotesque lettering by Mathieu Triay (SIL OFL 1.1) as outlines. No font binaries, third-party ad services or extra image files are distributed here. Preserve the original marks and the project license.
