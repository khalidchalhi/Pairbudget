# Sprint 03 - Abuse Control And Idempotency

## Goal

Make invite, signup, transaction, export, and deletion flows safer against retries, double taps, abuse, and race conditions.

Vault basis:

- Security Best Practices: rate limit auth, signup, password reset, invite, export, public and expensive routes.
- App Development Standards: critical mutations should be retry-safe with idempotency keys or database uniqueness.
- System Design & Scaling: queues/retries and distributed systems require idempotent writes.

## Current State

The app has `src/lib/rateLimiter.ts`, but it is an in-memory client/browser limiter. That is useful for UX but not real abuse protection:

- it resets on refresh
- it is per browser tab/runtime
- it is not shared across devices
- it can be bypassed by direct Firebase SDK calls

There are also race risks:

- `joinPocket()` queries by invite code, checks participant count, then updates. Two users can race into the same pocket.
- `createPocket()` generates a 6-character code without a uniqueness reservation.
- `addTransaction()` is transactional for balance updates, but no idempotency key exists for double submit/retry.

## Files To Change

- `src/lib/rateLimiter.ts`
- `src/constants/config.ts`
- `src/services/authService.ts`
- `src/services/pocketService.ts`
- `src/components/dashboard/AddTransactionModal.tsx`
- `src/components/pocket-setup/CreatePocketForm.tsx`
- `src/components/pocket-setup/JoinPocketForm.tsx`
- `functions/src/index.ts`
- `firestore.rules`
- tests for services and rules

## Tasks

### 1. Keep Client Rate Limits As UX Only

Rename or document the existing limiter as a UX throttle:

- it can prevent accidental repeated clicks
- it cannot be the production security control

Add comments or docs so future agents do not mistake it for real rate limiting.

### 2. Make Invite Codes Unique

Recommended design:

- Add an `inviteCodes/{code}` document when creating a pocket.
- Use a transaction to reserve the invite code.
- Retry generation on collision.
- Store:
  - `code`
  - `pocketId`
  - `createdBy`
  - `createdAt`
  - `expiresAt` if invite expiry is desired later

Alternative:

- Keep querying `pockets` by invite code, but use a transaction and collision retry. This is less clean than a dedicated index collection.

### 3. Make Join Pocket Transactional

Wrap join in a Firestore transaction:

- load invite code record or pocket record
- verify pocket exists
- verify not deleted
- verify actor is not already a participant
- verify participant count below limit
- update participants and role atomically
- update user's `pocketIds` consistently or define recovery behavior if profile update fails

### 4. Add Idempotency For Transaction Creation

Generate a client intent ID for each add transaction submit:

- `clientMutationId`
- stored on the transaction
- unique by `pocketId + userId + clientMutationId`

In `addTransaction()`:

- if the same mutation already exists, return it instead of creating a duplicate
- do not increment balance twice

If Firestore uniqueness is hard, use deterministic transaction doc ID:

```text
transactions/{pocketId}_{userId}_{clientMutationId}
```

or an `idempotencyKeys` collection.

### 5. Add Idempotency For Destructive Actions

Review:

- delete transaction
- delete pocket
- leave pocket
- delete account

Each should tolerate retry without corrupting totals or throwing confusing errors.

Examples:

- deleting an already deleted transaction returns success or safe "already deleted" state
- leaving a pocket twice does not recreate state
- account deletion handles partial Firebase Auth deletion failure with a clear recovery path

### 6. Add Real Abuse Controls Where Firebase Allows

For production-grade abuse controls, use one of:

- Cloud Functions callable endpoints for invite joins and sensitive mutations
- Firebase App Check
- Firestore-backed abuse counters with strict rules
- provider-level Firebase Auth protections
- reCAPTCHA/App Check for suspicious signup or invite behavior

Document the chosen MVP path.

## Acceptance Criteria

- Invite code creation cannot silently collide.
- Join pocket cannot exceed the intended participant limit under concurrent joins.
- Add transaction cannot duplicate balance changes if the user double-clicks, refreshes, or retries.
- Client rate limiter is documented as UX-only.
- Sensitive flows have a realistic server/Firebase-backed abuse-control plan.
- Tests cover retry/double-submit behavior.

## Required Tests

Unit tests:

- invite code collision retry
- concurrent join behavior
- duplicate add transaction idempotency
- delete transaction retry
- delete pocket retry

Rules/emulator tests:

- user cannot create arbitrary invite mappings
- user cannot join full pocket through direct write
- user cannot forge another user's mutation ID

Run:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
firebase emulators:exec --only firestore "npm run test:rules"
```

## Done Means

Common retries, double-clicks, and invite abuse do not create duplicate money movements or broken pocket membership.

