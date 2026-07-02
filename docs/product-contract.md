# PairBudget Product Contract

## Purpose

PairBudget is a shared budgeting app for two people who manage money together through one or more pockets. This document is the source of truth for product behavior, role permissions, export scope, deletion semantics, and timestamp meaning.

## Primary Users

- Provider: the participant who can fund a pocket and manage pocket-level actions.
- Spender: the participant who records expenses and can manage their own transactions.

## Pocket Model

A pocket is a shared expense container with:

- a name,
- an invite code,
- up to two participants,
- one role per participant,
- transactions,
- running aggregate totals for balance, total funded, and total spent.

PairBudget is strictly two-person in the current product. The data model uses arrays/maps that could later support more members, but group budgeting is not part of the current contract.

## Pocket Actions

Both providers and spenders can create pockets.

Both providers and spenders can join a pocket by invite code when the pocket has fewer than two participants.

Both providers and spenders can invite a second participant by sharing the pocket invite code or invite link.

Both providers and spenders can leave a pocket.

Only providers can delete a pocket.

When the provider leaves, the remaining participant becomes provider so the pocket still has an owner.

When the last member leaves, the pocket is marked deleted and its transactions are removed during account deletion cleanup.

## Transaction Permissions

PairBudget uses Option A:

- Providers can edit and delete every transaction in the pocket.
- Spenders can edit and delete only transactions they created.

Both roles can add funds.

Only spenders can add expenses in the UI. The service layer accepts both transaction types for authorized pocket participants; UI and product copy define the user-facing workflow.

## Transaction Timestamps

Transaction timestamps have distinct meanings:

- `date`: the user-facing business date for the transaction and the field used to order history.
- `createdAt`: the immutable record creation time.
- `updatedAt`: the last edit time.

Editing a transaction must not change `date` or `createdAt`. Editing writes `updatedAt`, so an old transaction does not jump to the top of history just because it was modified.

## Export Contract

Profile/user export means the ZIP export from Dashboard/Profile scope:

- current user's profile data,
- transactions created by the current user.

User transaction export means transactions where `transaction.userId` equals the current user's UID.

Pocket export means all transactions in a pocket. PairBudget does not expose full pocket export in the MVP.

Filtered export means only the visible filtered list in All Transactions. PairBudget exposes this as a filtered CSV export.

Current MVP exports:

- Dashboard quick action: "Export My Data", a ZIP containing the current user's profile and own transactions.
- All Transactions page: "Export Filtered CSV", a CSV containing only the currently visible filtered transaction list.

## Account Deletion

Account deletion must:

- delete the current user's Firestore profile,
- remove the user from pocket participant and role mappings,
- delete transactions created by the current user,
- mark a pocket deleted and delete its transactions when the user was the last participant,
- reassign provider to the remaining participant when needed,
- attempt to delete the Firebase Auth record after Firestore cleanup.

Account deletion may retain audit logs for security and operational investigations.

## Non-Goals

- More than two active members per pocket.
- Full pocket export in the MVP.
- Provider-only expense approval workflows.
- Historical role transfer history in the user interface.
- Manual transaction business-date editing.

## Backlog

- Add a first-class full pocket export for participants.
- Move provider reassignment on leave into a dedicated audited service path outside account deletion.
- Add explicit UI for transaction business dates if users need manual backdating.
- Add automated Firestore rules tests for Option A permissions.
