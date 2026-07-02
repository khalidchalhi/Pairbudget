# Sprint 02 - Firestore Security And Audit Trail

## Goal

Make Firestore rules, authorization behavior, and audit logging match the vault security standards.

Vault basis:

- Security Best Practices: auth is not authorization; test IDOR manually and with negative tests.
- App Development Standards: backend authorization, validation, safe errors, and audit events on important mutations.
- Web Dev & SEO pre-deployment checklist: user ownership/UUID lock, protected URL checks, generic errors, logging, rollback.

## Critical Findings

### 1. Provider Transaction Permission Mismatch

Current app UI and service code allow provider management of other users' transactions, but `firestore.rules` blocks it:

```text
allow update, delete: if request.auth.uid == resource.data.userId
```

If the product keeps Provider as pocket manager, the rules must check the actor's role in the related pocket.

### 2. User Documents Are Too Readable

Current rules allow any signed-in user to read any user document:

```text
allow read: if isSignedIn();
```

This helps transaction display names, but it can expose emails, pocket IDs, language preferences, and other future private profile fields.

### 3. Audit Logs Are Not Actually Allowed

`src/lib/audit.ts` writes to `audit-logs`, but `firestore.rules` has no `audit-logs` match, so client writes are denied by default.

Even if a create rule is added, client-written audit logs can be forged. For a production-grade audit trail, important events should be written by a trusted server path.

## Files To Change

- `firestore.rules`
- `src/lib/audit.ts`
- `src/services/pocketService.ts`
- `src/services/authService.ts`
- `functions/src/index.ts`
- `src/services/*.test.ts`
- Add Firebase rules tests, likely under `src/security` or `tests/rules`

## Tasks

### 1. Add Firestore Rules Unit Tests

Add Firebase rules testing support:

- `@firebase/rules-unit-testing`
- a `test:rules` script
- a rules test setup that loads `firestore.rules`

Required test accounts:

- User A: provider of pocket A.
- User B: spender of pocket A.
- User C: unrelated user.

### 2. Test Current Negative Cases First

Before changing rules, write failing tests for:

- User C cannot read pocket A.
- User C cannot read transactions in pocket A.
- User B cannot edit User A transaction unless product contract allows it.
- Provider can or cannot edit spender transaction according to Sprint 01 decision.
- Signed-in unrelated users cannot read private user profile fields.
- Client cannot write forged audit logs.

### 3. Fix Transaction Update/Delete Rules

If Sprint 01 chooses Provider management:

- Read the transaction's `pocketId`.
- Read the related pocket.
- Permit update/delete when:
  - actor is a participant, and
  - actor owns the transaction or actor's pocket role is `provider`.

Also validate immutable fields:

- `pocketId` cannot change.
- `userId` cannot change.
- `createdAt` cannot change.
- `deletedBy` must equal `request.auth.uid` when soft-deleting.

### 4. Split Private User Profiles From Public Display Profiles

Recommended model:

- `users/{uid}`: private profile, readable/writable by owner only.
- `publicUsers/{uid}`: minimal display profile readable by signed-in pocket participants or all signed-in users if acceptable.

Minimal public fields:

- `uid`
- `name`
- optional avatar initials/color

Do not include:

- email
- pocket IDs
- preferred language if not needed
- private settings

Update:

- `getUserProfilesBatch`
- signup profile creation
- profile update flow
- tests

### 5. Move Audit Writes To Trusted Server Path

Best target:

- callable Cloud Function or HTTPS function for audit writes, or
- Firestore-triggered Cloud Functions that create audit records after important changes.

For MVP if no server path is added yet:

- Add a very restrictive client create-only rule:
  - signed in
  - `actorUid == request.auth.uid`
  - only allowed keys
  - no update/delete/read from client

But document this as a temporary compromise.

### 6. Protect Audit Logs

Rules must ensure:

- clients cannot read all audit logs
- clients cannot update audit logs
- clients cannot delete audit logs
- metadata cannot contain arbitrary large payloads
- audit records have required fields

## Acceptance Criteria

- Firestore rules tests exist and are runnable.
- Provider/spender transaction permissions match product contract.
- Unrelated users cannot read pockets, transactions, or private profile data.
- Public display names no longer require broad access to private user documents.
- Audit logging either works through a trusted server path or is explicitly restricted as temporary.
- README security claims are updated to match tested behavior.

## Required Tests

Run:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
firebase emulators:exec --only firestore "npm run test:rules"
```

Manual protected URL checks:

- Open `/en/dashboard` while logged out.
- Open `/en/all-transactions` while logged out.
- Log in as User C and attempt to access User A/B data through copied URLs or replayed requests.
- Logout and use browser back button. Private data must not remain visible as fresh data.

## Done Means

PairBudget's data boundary is tested at the Firestore rule layer, not only trusted in the UI.

