# Shared analytics

Use `@gumlark/blipit-core/analytics` in a game, the sport directory or a plain browser module. The event hook runs without React. It reads no cookies, storage, browser globals, location or identifiers. It cannot activate a provider. The sender and current eligibility decision belong to the host.

```ts
import { createAnalytics } from "@gumlark/blipit-core/analytics";

const track = createAnalytics({
  app: "legends",
  enabled: () => canCountThisVisit(),
  send: ({ name, details }) => report(name, details),
});

track("league_started", { teams: 16, games: 162, managed: "yes", how: "generated" });
```

## Events

| Event           | Fields                                                                                                        | When to count                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| screen_viewed   | screen from the fixed screen list in analytics.d.ts                                                           | A visible screen opens. A provider can map this to its existing page count.   |
| link_clicked    | link is legends, dynasty or gumlark                                                                           | A visitor activates an approved destination.                                  |
| game_started    | manager is on or off, view is classic, broadcast or radio, engine is classic or new                           | A player starts a new game. Exclude restored games and background simulation. |
| game_finished   | The same fields plus continued as yes or no                                                                   | A live game first reaches its final state.                                    |
| league_started  | teams from 1 to 256, games per team from 1 to 1000, managed as yes or no and how as generated, picked or next | Season creation succeeds.                                                     |
| league_finished | teams and games                                                                                               | The final season write succeeds.                                              |
| team_saved      | how is new, edit or import                                                                                    | The change is stored.                                                         |

The directory uses app `root` and can only report its home screen or a link. The games use `legends` and `dynasty`. Unknown keys, extra fields, non-integer counts, accessors and arbitrary strings drop the entire event. Keep simulations, account or visitor IDs, names, URLs, team details, progress, seeds, typed text and exception messages outside the hook.

## Environment and privacy

1. Keep the directory and Dynasty off without an approved provider. Keep Legends' existing production and staging policies. Adding a DNS alias never opts a site in.
2. Check the exact host and build, user choices, GPC, Do Not Track and connectivity at dispatch. Disable bots, previews and tests by default. Explicit test traffic must stay isolated. Recheck the same policy before sending any local queue. Drop entries on denial or failure.
3. Keep the existing recording answer separate from anonymous counts. Never transfer consent, session identity or progress between sites.
4. Use one dispatch path per action. Test with an in-memory sender. A provider failure must leave navigation and gameplay intact.

Open the Core analytics example in Storybook to try the event hook locally. The sample only updates a status message.

## Optional PostHog client

Only approved sites should install `posthog-js@1.467.6` alongside Core and import `@gumlark/blipit-core/posthog` in a browser. The root package and `/analytics` remain usable without the SDK. This entry requires a bundler and a host implementation of `VisitSource`. Use one client per document.

```ts
import { createPostHogClient, type VisitSource } from "@gumlark/blipit-core/posthog";

export function connectVisits(source: VisitSource, publicPage: () => string) {
  const client = createPostHogClient({ page: publicPage });
  client.connect(source);
}
```

The host provides a public project key, the approved proxy, anonymous tab and session IDs, an event subscription and a live permission check. The host owns route templates and validation of **all** submitted fields. Use only sanitized URL and event properties. Never pass the raw location, referrer, typed content or a saved identifier. The client discards SDK enrichment outside a short list of metadata and numeric measurements. It pairs exits with permitted pageviews and asks the source for a fresh view after a page restore. The source should call `onForget` on opt-out and `onTabRollover` on tab expiry.

General autocapture, form events, heatmaps and dead swipes are off. A host can send sanitized errors explicitly. The client counts pageviews from the router, pairs exits and keeps numeric performance metrics. It omits network timing and raw attribution. The host checks eligibility as it drains its own queue, so the SDK does not add a second batch delay.

### Optional control and performance diagnostics

Supply `diagnostics: { controls: ["play"], components: ["menu"] }` to opt in. Use static, public names only. The SDK detects a potential dead click when it observes no response to a click. The client keeps only the first approved `data-testid` on the clicked element or its ancestors as `control` on `$dead_click`. It discards pending candidates at view boundaries and on opt-out. A dead click is a signal to investigate, since some actions have no observable page change.

Web Vitals can include `inp_component`, `lcp_component` and `cls_component` when the corresponding target path starts at a listed DOM id. Unrecognized targets contribute only numeric measurements. Both lists default to empty. The client discards text, selectors, element chains, resource URLs and coordinates. Tests marked by the host are excluded. No replay permission is implied.

The SDK sends each approved payload once. A failed delivery can lose a measurement. Automatic retries reuse previously approved payloads after consent changes. Core disables the SDK retry queue before the first host event and pins the optional peer because this switch uses an SDK internal. Run the real SDK opt-out regression before upgrading or replacing that switch.

Replay stays off unless a host provides its own `replay.allowed`, `maskText` and `maskAttribute` policy and explicitly calls `await client.startRecording(source)`. Call `client.stopRecording()` immediately on withdrawal. Tests cannot record. Keep replay permission independent from anonymous counts. No other entry point imports the recorder.

### Optional browser profiles

Profiles are off by default. Providing `replay.allowed` alone never enables them. A host can supply `browserProfileId(source)` returning its existing random UUIDv7 only while explicit browser recognition permission and verified retention controls apply. Return undefined for all other visits, including staging. Core checks it against the current ID at initialization and delivery. The host must never return a tab or session ID.

On either boundary, discard queued work, rotate the browser, tab and session IDs and stop the old recorder before resuming. Never attach an earlier visit, identify a user, alias IDs or copy an ID through a save. An event carrying a previously profiled ID can still join that profile even with processing disabled. Withdrawal therefore needs a new ID. Deleting a cookie does not delete a server profile.

The SDK uses memory and enables person processing only for the approved browser. The sender strips automatic person updates. There are no names, login IDs or custom profile properties. [PostHog keeps profiles until deleted](https://posthog.com/docs/privacy/data-storage#data-retention). Do not deploy this option without a published policy and verified server-side deletion schedule.
