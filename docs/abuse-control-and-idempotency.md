# Abuse Control And Idempotency

## Client UX Throttles

`src/lib/rateLimiter.ts` is a client-side UX throttle only. It reduces accidental repeated clicks, but it is not a security boundary because users can refresh, use another browser, or call Firebase APIs directly.

## Current MVP Controls

- Invite codes are reserved in `inviteCodes/{code}` inside the same Firestore transaction that creates the pocket.
- Pocket creation retries invite-code generation on reservation collision.
- Joining a pocket runs in a Firestore transaction that reads the invite reservation and pocket, checks capacity, updates membership, and updates the user's private profile together.
- Transaction creation requires a `clientMutationId` and uses deterministic document ID `pocketId_userId_clientMutationId`.
- Retrying the same transaction mutation returns the existing transaction and does not apply balance increments again.
- Transaction deletes, pocket deletes, and pocket leaves are retry-safe no-ops when the target is already gone or already marked deleted.
- Account deletion removes Firestore data before deleting the Firebase Auth user; Firestore deletes are safe to retry, so an Auth deletion failure can be recovered by reauthenticating and trying account deletion again.
- Firestore rules block arbitrary invite mappings, joining full pockets through direct writes, and forged transaction mutation identities.

## Production Hardening Plan

- Enable Firebase App Check for the web app and callable Cloud Functions.
- Move invite join and high-risk mutations to callable Cloud Functions if abuse increases or stronger rate limits are needed.
- Add Firestore-backed or server-side counters for signup, invite join, export, and mutation attempts.
- Use Firebase Auth provider protections and reCAPTCHA/App Check for suspicious signup and invite behavior.
- Keep rule-layer emulator tests for IDOR, direct-write, and retry edge cases in CI.
