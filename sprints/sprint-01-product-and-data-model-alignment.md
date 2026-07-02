# Sprint 01 - Product And Data Model Alignment

## Goal

Make PairBudget's product promises, data model, role model, and documentation agree before deeper hardening begins.

Vault basis:

- App Development Standards: define roles, workflow, permissions, acceptance criteria, edge cases, and non-goals before implementation.
- System Design & Scaling: ask how data flows, who owns what, and who talks to what.
- UI UX Best Practices: users should know where to look, what belongs together, and how to recover.

## Why This Sprint Exists

The app has a strong feature set, but several promises and implementation details are not fully aligned:

- `README.md` says Provider can edit any transaction.
- `Dashboard.tsx` and `AllTransactionsPage` show provider edit/delete actions for other users' transactions.
- `firestore.rules` only allows transaction owner updates/deletes.
- `CLAUDE.md` says Next.js 15.3.4, while `package.json` uses Next.js 16.2.4.
- Export behavior is not clearly defined: user export, pocket export, filtered export, and full history export are different promises.
- Transaction edit currently updates `date`, which can move an old transaction to the top instead of preserving the original transaction date.

This sprint should remove ambiguity before security and scaling changes lock in the contracts.

## Files To Review

- `README.md`
- `CLAUDE.md`
- `src/types/index.ts`
- `src/services/pocketService.ts`
- `src/services/authService.ts`
- `src/services/exportService.ts`
- `src/components/Dashboard.tsx`
- `src/app/[locale]/all-transactions/page.tsx`
- `firestore.rules`
- `src/messages/en.json`
- `src/messages/fr.json`
- `src/messages/ar.json`

## Tasks

### 1. Write Product Contract Notes

Create a project document such as `docs/product-contract.md` covering:

- Primary users: Provider and Spender.
- What a pocket is.
- Whether PairBudget is strictly two-person or may later support more members.
- Who can create pockets.
- Who can join pockets.
- Who can invite.
- Who can add funds.
- Who can add expenses.
- Who can edit transactions.
- Who can delete transactions.
- Who can leave a pocket.
- Who can delete a pocket.
- What happens when the provider leaves.
- What happens when the last member leaves.
- What export means.
- What account deletion must delete, retain, or anonymize.

### 2. Decide The Transaction Permission Model

Pick one and make the app, docs, rules, and tests match:

Option A:

- Provider can edit/delete every transaction in the pocket.
- Spender can edit/delete only their own transactions.

Option B:

- Every user can edit/delete only their own transactions.
- Provider only manages pocket-level actions.

Recommended for current README and UI: Option A.

### 3. Normalize Transaction Timestamps

Decide whether editing a transaction should change:

- `date` - the transaction's business date.
- `createdAt` - original record creation time.
- `updatedAt` - last modification time.

Recommended:

- Keep `date` as the user-facing transaction date.
- Keep `createdAt` immutable.
- Add `updatedAt` on edit.
- Do not reorder history just because a transaction was edited.

### 4. Define Export Behavior

Write exact export promises:

- Profile export: includes the current user's profile data.
- User transaction export: includes transactions created by the current user.
- Pocket export: includes all pocket transactions, only for pocket participants.
- Filtered export: includes only the visible filtered list.

Then decide which exports PairBudget should expose now.

Recommended MVP:

- Keep profile/user export in Profile or Dashboard.
- Keep filtered CSV export in All Transactions.
- Rename UI copy so users do not assume filtered export is full pocket export.

### 5. Fix Documentation Drift

Update project docs to match the actual stack:

- Next.js version from `package.json`.
- Tailwind CSS v4.
- Firebase Auth + Firestore.
- Cloud Functions scheduled cleanup.
- Sentry.
- Unit/e2e/CI setup.

## Acceptance Criteria

- Product contract doc exists and describes roles, actions, permissions, exports, deletion, and non-goals.
- README and `CLAUDE.md` match the actual implementation and package versions.
- The chosen transaction permission model is written clearly.
- Export behavior is named accurately in UI copy and docs.
- Transaction date semantics are decided and documented.
- Any deferred decision is added to a backlog section in the sprint or docs.

## Required Tests

Add or update unit tests for:

- Provider transaction management permission.
- Spender own transaction management permission.
- Spender cannot manage another user's transaction.
- Transaction edit does not change immutable fields unexpectedly.
- Export functions match their promised scope.

Run:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Done Means

The app's stated behavior and implemented behavior no longer contradict each other.

