# Offline delivery plan

Only a host with an active affirmative grant covering local analytics storage may opt in. Existing online reporting is unchanged. The [studio notice](https://gumlark.com/privacy) currently covers counts, recording and browser recognition. Before enabling a game, disclose buffering and seek permission for this scope. Example wording for review follows.

> If you agree to offline counts, we keep up to 100 short game events on this browser for retry for up to a day. We try again when you reconnect or return. We discard expired events on the next check. Changing your answer or browser ID cancels delivery. We never queue recordings, saves or typed text.

## Acceptance checks

- Reuse Core's typed event validation. No replay, exceptions, URLs, user content, arbitrary properties or stored browser and session IDs.
- Require production eligibility and a current permission bound to this game and consent generation before writes, reads and sends. Drop old generations. No backfill before OK.
- Serialize same-origin tabs. Bound storage by age, count and bytes. Keep original occurrence times and random event UUIDs across retries. Only an acknowledged ingestion request can advance delivery. Never enable SDK background retries.
- Exercise offline restart, reconnect, lost acknowledgements, outage backoff, tab races, withdrawal, expired cookies, changed permissions, blocked storage and deletion using synthetic data. Keep gameplay independent of delivery.
- Release the package separately. Verify an opt-in Legends consumer with intercepted traffic before rollout. Keep the chooser and unreviewed games off.

## Browser integration

Import `createOfflineQueue` from `@gumlark/blipit-core/offline` after host eligibility has been established. Use only for production games with a reviewed offline grant. The chooser, previews and test tabs stay out. Keep recording separate.

```ts
const queue = createOfflineQueue({
  app: "legends",
  token: publicProjectToken,
  grant: () => {
    // Re-read the shared cookies and local opt-out on every call, even while offline.
    const grant = readCurrentOfflineGrant();
    if (!grant || !grant.disclosed || !mayUseBrowserId()) return undefined;
    return {
      production: true,
      offline: true,
      browserId: grant.id,
      expiresAt: grant.originalExpiryMs,
    };
  },
});
```

Use a fixed original grant expiry, never a rolling cookie renewal. Every new permission after a refusal must use a new browser ID. For each Core-validated game event choose exactly one path. Call `queue.track(name, details)` only when offline. Keep the existing online adapter otherwise. Do not pass an old event to the online adapter after reconnect.

Read consent independently of connectivity. A recording OK alone does not grant offline storage. The host must check disclosure, test overrides, browser signals, age eligibility, cookie lifetime and retention clearance. Call `queue.forget()` when withdrawing, changing ID, clearing data or erasing a game. Stop supplying grants first. Call `queue.flush()` on cookie changes or returning to the foreground. Use `queue.close()` to detach listeners without erasing still-permitted offline work. A request already received cannot be recalled. Check every game origin for retained data when processing erasure requests.

One IndexedDB record per game holds at most 100 validated events and 32 KiB of plaintext plus encryption overhead. Each row holds a random event UUID, occurrence time, fixed fields and retry state. Web Crypto binds the record to the current ID and grant expiry. This avoids storing a second ID. Same-origin scripts with cookie access are still trusted. No migration, cross-origin copying or session replay. A closed browser cannot run cleanup, so expired data is dropped at the next check. Storage failures can lose events.

Same-origin tabs serialize with Web Locks. Six attempts per event at most under normal storage operation, one at a time, eight seconds per request, exponential delays starting at one minute. A failed response blocks younger events until retry or discard. Only this queue uses the [capture API](https://posthog.com/docs/api/capture) via the studio proxy. An HTTP success acknowledges transport only. [Event deduplication](https://posthog.com/docs/data/events#event-deduplication) is eventual. A crash after transmission can repeat a request with the same UUID, name, ID and original timestamp. Never rely on exactly-once delivery. No SDK retry switch is changed.
