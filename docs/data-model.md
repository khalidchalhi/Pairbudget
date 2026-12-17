# Data Model And Query Map

## Growth Assumptions

- MVP pocket size is 2 participants.
- Dashboard listens to at most 50 recent transactions per pocket.
- All Transactions reads 20 transactions per page.
- Client operations must not read more than 500 documents without an explicit product decision.
- User export supports up to 500 transactions in the browser. Larger exports should move to a server-side job or support workflow.
- Recommended ceiling before deeper optimization: 10,000 transactions per pocket.

## Collections

### users/{uid}

Private user profile owned by the authenticated user.

Shape:

- `uid`, `email`, `name`
- `preferredCurrency`, `preferredLanguage`
- `pocketIds`, `currentPocketId`
- `createdAt`, `updatedAt`

Primary queries:

| File/function | Filters | Order | Index | Max result |
| --- | --- | --- | --- | --- |
| `authService.getUserProfile` | document by uid | none | document lookup | 1 |
| `authService.deleteUserAccountAndData` | document by uid | none | document lookup | 1 |

### publicUsers/{uid}

Public display profile for participant names. Private account fields do not live here.

Shape:

- `uid`
- `name`

Primary queries:

| File/function | Filters | Order | Index | Max result |
| --- | --- | --- | --- | --- |
| `authService.getUserProfilesBatch` | `uid in [...]` | none | single-field `uid` | 10 per chunk |

### pockets/{pocketId}

Pocket metadata and aggregate balances.

Shape:

- `id`, `name`, `inviteCode`
- `participants`
- `roles`
- `balance`, `totalFunded`, `totalSpent`
- `createdAt`, `deleted`, `deletedAt`, `deletedBy`

Ownership:

- Participants may read.
- Both roles can delete pockets they belong to.
- Participants can leave.

Primary queries:

| File/function | Filters | Order | Index | Max result |
| --- | --- | --- | --- | --- |
| `pocketService.getPocket` / `subscribeToPocket` | document by id | none | document lookup | 1 |
| `functions.cleanupSoftDeletedData` | `deleted == true`, `deletedAt <= cutoff` | none | `pockets(deleted asc, deletedAt asc)` | daily cleanup batch |

### inviteCodes/{code}

Unique reservation for pocket invite codes.

Shape:

- `code`
- `pocketId`
- `createdBy`
- `createdAt`
- optional future `expiresAt`

Primary queries:

| File/function | Filters | Order | Index | Max result |
| --- | --- | --- | --- | --- |
| `pocketService.createPocket` | document by code inside transaction | none | document lookup | 1 |
| `pocketService.joinPocket` | document by code inside transaction | none | document lookup | 1 |

### transactions/{pocketId}_{userId}_{clientMutationId}

Money movement record. The deterministic document id is the idempotency key for creates.

Shape:

- `pocketId`
- `userId`
- `clientMutationId`
- `mutationKey`
- `type`
- `category`
- `description`
- `amount`
- `date`
- `createdAt`, `updatedAt`
- optional `receiptUrl`
- optional `deleted`, `deletedAt`, `deletedBy`

Ownership:

- Pocket participants can read.
- Providers can edit/delete any pocket transaction.
- Spenders can edit/delete their own transactions.

Primary queries:

| File/function | Filters | Order | Index | Max result |
| --- | --- | --- | --- | --- |
| `pocketService.subscribeToTransactions` | `pocketId == id` | `date desc` | `transactions(pocketId asc, date desc)` | 50 |
| `pocketService.fetchTransactionsPage` | `pocketId == id` | `date desc` | `transactions(pocketId asc, date desc)` | 20 |
| `pocketService.fetchTransactionsPage` | `pocketId == id`, `type == value` | `date desc` | `transactions(pocketId asc, type asc, date desc)` | 20 |
| `pocketService.fetchTransactionsPage` | `pocketId == id`, `category == value` | `date desc` | `transactions(pocketId asc, category asc, date desc)` | 20 |
| `pocketService.fetchTransactionsPage` | `pocketId == id`, `type == value`, `category == value` | `date desc` | `transactions(pocketId asc, type asc, category asc, date desc)` | 20 |
| `pocketService.fetchTransactionsPage` | any above plus `date >= from` and/or `date <= to` | `date desc` | same matching composite ending in `date desc` | 20 |
| `exportService.exportUserData` | `userId == uid` | `createdAt desc` | `transactions(userId asc, createdAt desc)` | 501 read, 500 exported |
| `functions.cleanupSoftDeletedData` | `pocketId == id` | none | single-field `pocketId` | 450 per cleanup pass |

Limitations:

- Deleted transactions are filtered client-side after bounded reads because Firestore cannot query `deleted != true` cheaply across every existing query shape without more index variants.
- Free-text description search is client-side over loaded pages for MVP. Large global search should use Algolia, Meilisearch, Postgres, or another search index.

### audit-logs/{auditLogId}

Append-only audit trail written by trusted Cloud Functions.

Shape:

- `actorUid`
- `action`
- `targetId`
- `targetType`
- `metadata`
- `ip`, `userAgent`
- `createdAt`

Primary queries:

No client reads in MVP. Future admin/support views should add explicit indexes and role-gated callable functions.

## Performance Budget

| Flow | MVP target |
| --- | --- |
| Dashboard first usable render | under 2 seconds on typical broadband after auth state resolves |
| Dashboard transaction listener | no more than 50 documents |
| All Transactions initial load | 20 documents |
| All Transactions page size | 20 documents |
| Add transaction latency | under 1 second after submit on healthy network |
| Switch pocket latency | one pocket document plus 50 recent transactions |
| User export | up to 500 transactions in-browser |
| Max recommended transactions per pocket | 10,000 before adding server export/search or archival |

## Required Indexes

The canonical index manifest is `firestore.indexes.json`. Deploy it with Firebase before enabling production traffic:

```bash
firebase deploy --only firestore:indexes
```

Missing indexes must fail safely. The app should show a retryable error instead of falling back to unbounded reads.
