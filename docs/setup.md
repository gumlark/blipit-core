# Shared setup and editors

Use the [routed wizard](https://gumlark.github.io/blipit-core/?path=/story/leagues-setup--routed-wizard) and [player editor](https://gumlark.github.io/blipit-core/?path=/story/game-editor--player) in the game theme. Import from `@gumlark/blipit-components/game`. These controls take no dependency on either router, game database or sport rules.

## Season creation

Mount `WizardPage` inside the existing game shell. Pass the current step identity to `stepKey` so the heading gets focus and the content scrolls to the top on a step change. Use `Steps` with `onBack` for earlier steps and a single `WizardActions` row. The actions have space outside the scroll area. Pass `blocked` and `busy` during a pending write, and keep route protection and draft recovery in the game.

Start with Format, Teams or Clubs, Divisions and Review. Generate the seeds by default. Put `AdvancedSeed` on the team step before a draw, with the second field as its child when lineups and schedules use different keys. Name each reroll separately. Mark the invalid field, associate the error and open the details on validation failure. The host handles schedule lengths, roster eligibility, team generation, status, lineup validation, seeding, playoff format and standings points.

## Player and team controls

`useTabs({tabs, open, panelId, onOpen})` returns a function for each button's props. Use unique panel IDs, one labelled tablist per editor and `tabId(panelId, open)` for the panel's accessible name. Keep edited values in the parent. Left and right wrap within this group. Home and End select the first and last tabs.

`ChoiceRow` uses named radio buttons, `RangeRow` exposes a numerical value with a spoken description and `SwatchesRow` gives each color a name. Each sport owns available positions, skin and jersey choices, equipment, camera framing and ratings budgets. Keep the next player's name in the same foreground color as the button label.

## Review

Check 320px with doubled text, 390 × 844 with 16 teams, tablet and desktop. Inspect keyboard order, scroll position, native radio and slider input, safe areas, busy actions and restoration after cancelling. Run the Storybook keyboard, touch and axe checks. Both games must also exercise real routes and retained edits in their own browser tests.
