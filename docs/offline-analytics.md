# Offline delivery plan

Only a host with an active affirmative grant covering local analytics storage may opt in. Existing online reporting is unchanged. The [studio notice](https://gumlark.com/privacy) currently covers counts, recording and browser recognition. Before enabling a game, disclose buffering and seek permission for this scope. Example wording for review follows.

> If you agree to offline counts, we keep up to 100 short game events on this browser for retry for up to a day. We try again when you reconnect or return. We discard expired events on the next check. Changing your answer or browser ID cancels delivery. We never queue recordings, saves or typed text.

## Acceptance checks

- Reuse Core's typed event validation. No replay, exceptions, URLs, user content, arbitrary properties or stored browser and session IDs.
- Require production eligibility and a current permission bound to this game and consent generation before writes, reads and sends. Drop old generations. No backfill before OK.
- Serialize same-origin tabs. Bound storage by age, count and bytes. Keep original occurrence times and random event UUIDs across retries. Only an acknowledged ingestion request can advance delivery. Never enable SDK background retries.
- Exercise offline restart, reconnect, lost acknowledgements, outage backoff, tab races, withdrawal, expired cookies, changed permissions, blocked storage and deletion using synthetic data. Keep gameplay independent of delivery.
- Release the package separately. Verify an opt-in Legends consumer with intercepted traffic before rollout. Keep the chooser and unreviewed games off.

## Reconnect with delayed permission

Keep local consent and network authorization separate. A valid grant permits bounded storage for that browser and deadline. Missing permission, withdrawal, expiry or a different identity invalidates previous data. Never return an expired or guessed grant to wait for a response.

When a game also needs a fresh server receipt, supply a synchronous `canDeliver` callback. Only true permits dispatch. While pending, unavailable or throwing, the queue rechecks age and ownership, retains eligible rows and waits. Call `void queue.flush()` on clearance changes so delivery can resume on the same connection. The queue also polls pending delivery with bounded intervals. Omit this callback only when local approval is sufficient. A late response never restores withdrawn permission. The host must validate the receipt against the current ID and original deadline and call `forget()` on withdrawal.

Regression checks cover an offline restart, a pending online reload, subsequent clearance, stable IDs across lost acknowledgements, and withdrawal from another tab before late approval. Use intercepted requests only.

## Browser integration

Install the optional peer `@posthog/core` (tested with 1.74.6). Import `createOfflineQueue` from `@gumlark/blipit-core/offline` after host eligibility has been established. Use only for production games with a reviewed offline grant. The chooser, previews and test tabs stay out. Keep recording separate.

```ts
const queue = createOfflineQueue({
  app: "legends",
  token: publicProjectToken,
  canDeliver: () => hasCurrentServerClearance(),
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

Same-origin tabs serialize with Web Locks. Six attempts per event at most under normal storage operation, one at a time, eight seconds per request, exponential delays starting at one minute. A failed response blocks younger events until retry or discard. The official SDK’s public `@posthog/core/capture-v1` sender serializes the event, checks its result and calls onAccepted. It owns no retries. The browser transport enforces the exact studio proxy endpoint, omits credentials and referrers and refuses redirects. Verify proxy CORS, SDK headers and the /i/v1/analytics/events route before activation. No direct ingestion fallback. Acceptance cannot guarantee the event will appear in reports. [Event deduplication](https://posthog.com/docs/data/events#event-deduplication) is eventual. A crash after transmission can repeat a request with the same UUID, name, ID and original timestamp. Never rely on exactly-once delivery. No SDK retry switch is changed.

## Proxy verification

The [Capture V1 protocol](https://posthog.com/docs/api/capture-v1) uses the same event UUIDv7, request UUID, occurrence timestamp and batch creation time on retry. The attempt increases and the request timestamp advances. No clock skew adjustment or profile mutation. The SDK checks the response results map by event UUID. A terminal drop ends retries. Network failures and retryable responses respect backoff and Retry-After.

On December 31, 2026, a read-only OPTIONS check from both Legends production origins allowed POST and OPTIONS without a redirect at the path above, with Authorization, Content-Type, PostHog-Sdk-Info, PostHog-Request-Id, PostHog-Attempt and PostHog-Request-Timestamp. It sent no token, cookie or event. This confirms preflight only. Browser tests intercept all requests and check the body and acknowledgement.

Legends must use its existing host eligibility, robot check, isTest and the tab’s blipit:count choice even after navigation removes ?count=off or ?count=test. Check them before construction and again in grant(). Never use canSend() alone for offline permission. The queue has a second tab check. Dynasty support is tested with fake permission only. No Hockey or chooser activation. Future games need explicit studio policy coverage, reviewed host and event allowlists, authorized deletion and denial tests before adding a scope.
