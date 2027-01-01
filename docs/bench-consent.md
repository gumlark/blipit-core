# Bench Boss consent rollout proposal

The component and adapter are inert until mounted and explicitly enabled. This change authorizes no telemetry. Leave Bench Boss disabled, including the prompt, until review. The [published privacy notice](https://gumlark.com/privacy) says only Legends counts and records, and says Hockey Dynasty has no tracking cookies. A name change does not extend the Legends disclosure.

## Proposed notice for review

Update the summary, BlipIt sports section and hockey section together. Keep the Legends offline choice and its date specific to Legends.

> Bench Boss Hockey uses optional counts on benchboss.blipit.net. If you choose OK, we use PostHog to count visits and game actions, with a random visit number. No thanks or Close sends no counts. We keep your choice in this browser for up to a year. You can change it in Settings. We do not record your screen or send names, typing, teams or save files. Your hockey OK does not turn on recording, create a browser profile or let us count offline play. Don’t count me stops counts across BlipIt sports games and removes the shared ID. If you are offline, cleanup may wait until you reconnect and reopen the game.

Confirm the final event list, retention and applicable processors before publication. Do not use a hockey OK to infer permission in another game.

## Consumer contract

- Render one dedicated host using `consentMarkup({mode:"counts"})` from `@gumlark/blipit-components/consent` and import `@gumlark/blipit-components/consent.css`. Bind only after mount, call the returned disposer before replacing the host, then unmount on an answer. Use an isolated no-op callback for visual previews.
- Import `createConsent` from `@gumlark/blipit-core/consent`. Use `createConsent(window,{mode:"counts",enabled:false})` until authorized. Bind the callback to `state.write`. Use `state.read` and `state.subscribe` for Settings and call `state.dispose()` on teardown. Show the prompt only for undefined. Shared no and off override local choices. A shared OK never enables hockey. An explicit shared off deletes the BlipIt ID. Only the existing shared consent owner can clear a shared refusal.
- Check `state.read() === "yes"` and connectivity before capture and each send. On loss of permission, drop queued work, call the reporter forget hook and rotate ephemeral IDs before subsequent admission. Never attach the Legends ID to a hockey count. Storage errors, test and off tabs, automation, DNT, GPC, preview, staging, former aliases and non-HTTPS hosts must not send.
- Use the official Core client with the BlipIt public project token (project 838286) via https://e.gumlark.com. Set app to benchboss, sport to hockey and environment to production on the host event source. Use only reviewed templates and bounded shared event fields. Omit browserProfileId, replay and diagnostics. No identify, alias, person updates, raw paths, error bodies, console logs, replay or durable event queue. Neither the old dynasty offline scope nor Legends offline permission applies.
- The [cleanup receiver](https://github.com/gumlark/gumlark.com/pull/48) at 1a47460 permits only the two exact Legends origins. A separate review must admit only https://benchboss.blipit.net to credentialed withdrawal and its preflight. Keep lease denied to hockey. Preserve receipt binding, intent and no-store checks. Pass an approved withdraw callback that returns true only after HTTP 204. A failed request must remain pending. Exercise both directions with synthetic receipts and close the original offline tab. Do not enable until the service and disclosure are approved.
- A later profile or recording proposal needs separate consent, admission, expiry and deletion verification. Test masking of attributes, SVG, canvas, inputs, custom names and save screens against intercepted payloads before enabling any replay.
- Run Core checks, inspect the seven packed archives and verify both imports in an empty consumer. Release through the reviewed version and npm workflows only after authorization. Then pin matching versions in Bench Boss with Yarn and repeat the privacy matrix before any rollout.
