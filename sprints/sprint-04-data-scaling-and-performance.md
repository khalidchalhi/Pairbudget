# Sprint 04 - Data Scaling And Performance

## Goal

Prepare PairBudget's Firestore data access, pagination, indexes, cleanup, and UI rendering for real usage growth.

Vault basis:

- System Design & Scaling: identify bottlenecks, index what you query, cache carefully, avoid loading unbounded data, use observability.
- App Development Standards: database ownership, constraints, indexes, backup thinking, and release readiness.
- Responsive SaaS CRM UI Patterns: large lists need pagination or virtualization; do not render thousands of records into the DOM.

## Current State

Good:

- Transactions are paginated in `fetchTransactionsPage()`.
- Dashboard only displays recent transactions.
- Firestore scheduled cleanup exists.
- README names a composite transaction index.

Needs hardening:

- `fetchTransactionsPage()` falls back to loading all pocket transactions if the composite index is missing.
- `subscribeToTransactions()` subscribes to every transaction in a pocket, not just recent transactions.
- `deletePocket()` updates related transactions one by one with `Promise.all`, which can fail or spike writes for large pockets.
- All Transactions filtering is client-side over loaded pages only.
- Export behavior can become expensive as data grows.
- There is no documented Firestore index manifest or capacity target.

## Files To Change

- `src/services/pocketService.ts`
- `src/services/exportService.ts`
- `src/app/[locale]/all-transactions/page.tsx`
- `functions/src/index.ts`
- `README.md`
- Add `docs/data-model.md`
- Add Firestore index documentation or `firestore.indexes.json` if using Firebase CLI

## Tasks

### 1. Write Data Model And Query Map

Create `docs/data-model.md` with:

- collections
- document shapes
- ownership fields
- query patterns
- required indexes
- expected growth assumptions

Minimum collections:

- `users`
- `publicUsers`
- `pockets`
- `inviteCodes`
- `transactions`
- `auditLogs` or `audit-logs`
- optional `idempotencyKeys`

For each query, document:

- file/function using it
- filters
- orderBy
- expected index
- expected max result size

### 2. Remove Dangerous Missing-Index Fallback

Current fallback:

- logs missing index
- queries every transaction for the pocket
- sorts in memory

Replace with:

- clear safe error
- developer-facing log
- user-facing retry/error state
- documented index requirement

Do not silently load unbounded data in production.

### 3. Limit Real-Time Dashboard Subscription

For dashboard, subscribe to the latest N transactions only:

- example: last 20 or last 50
- order by `date desc`
- include `deleted != true` strategy if Firestore query/index supports it, or filter client-side after limited query

All Transactions can use paginated reads instead of real-time full subscription.

### 4. Add Server-Side Filter Strategy

For large history:

- type filter should be query-backed where practical
- date range should be query-backed
- category filter should be query-backed if used often
- search by description may stay client-side for MVP or use a future search index

Document limitations:

- free-text search over Firestore is limited
- large search may need Algolia/Meilisearch/Postgres later

### 5. Batch Or Queue Large Cleanup Work

Update cleanup strategy:

- avoid unbounded `Promise.all`
- process writes in batches
- keep operation count under Firestore limits
- log count and duration
- handle partial failure

For `deletePocket()`:

- if user action soft-deletes pocket, do not immediately update every transaction unless necessary
- scheduled function can clean related data later
- UI should hide deleted pocket/transactions based on flags

### 6. Add Performance Budget

Document target budgets:

- dashboard first usable render
- all transactions page initial load
- add transaction latency
- switch pocket latency
- export max supported rows for MVP
- max recommended transactions per pocket before further optimization

Suggested MVP targets:

- dashboard subscribes to no more than 50 recent transactions
- all transactions page loads 20 to 50 per page
- no client operation reads more than 500 documents without explicit confirmation
- export warns or streams when large

## Acceptance Criteria

- Data model and query map exist.
- Required indexes are documented and/or configured.
- Missing Firestore index does not trigger unbounded reads in production.
- Dashboard real-time listener is bounded.
- All Transactions page behavior is clear for filters and pagination.
- Large cleanup work is batched or deferred safely.
- Performance budget is written and testable.

## Required Tests

Unit tests:

- pagination keeps cursor behavior
- missing index returns safe error behavior
- dashboard subscription query uses limit
- cleanup batch function handles more than 500 transaction docs

Manual/load tests:

- seed 1,000 transactions in one pocket
- seed 10,000 transactions if emulator setup allows
- dashboard remains usable
- all transactions pagination remains stable
- export behavior matches documented promise

Run:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run analyze
```

## Done Means

The app no longer depends on unbounded Firestore reads or full real-time transaction streams to feel fast.

