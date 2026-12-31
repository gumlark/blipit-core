# Offline delivery plan

Only a host with an active affirmative grant covering local analytics storage may opt in. Existing online reporting is unchanged. The [studio notice](https://gumlark.com/privacy) currently covers counts, recording and browser recognition. Before enabling a game, disclose buffering and seek permission for this scope. Example wording for review follows.

> If you agree to offline counts, we keep up to 100 short game events on this browser for retry for up to a day. We try again when you reconnect or return. We discard expired events on the next check. Changing your answer or browser ID cancels delivery. We never queue recordings, saves or typed text.

## Acceptance checks

- Reuse Core's typed event validation. No replay, exceptions, URLs, user content, arbitrary properties or stored browser and session IDs.
- Require production eligibility and a current permission bound to this game and consent generation before writes, reads and sends. Drop old generations. No backfill before OK.
- Serialize same-origin tabs. Bound storage by age, count and bytes. Keep original occurrence times and random event UUIDs across retries. Only an acknowledged ingestion request can advance delivery. Never enable SDK background retries.
- Exercise offline restart, reconnect, lost acknowledgements, outage backoff, tab races, withdrawal, expired cookies, changed permissions, blocked storage and deletion using synthetic data. Keep gameplay independent of delivery.
- Release the package separately. Verify an opt-in Legends consumer with intercepted traffic before rollout. Keep the chooser and unreviewed games off.
