# Sprint 08 - Launch Hardening And Load QA

## Goal

Run the final pre-launch hardening pass after the product, security, scalability, UX, observability, and CI sprints are complete.

Vault basis:

- App Development Standards: final release gate, ship/hold decision, smoke tests, rollback, mobile/desktop checks.
- Web Dev & SEO: pre-deployment checklist, post-launch monitoring, p95/p99 latency, alerts.
- System Design & Scaling: name the first bottleneck and validate with load testing.
- Security Best Practices: protected URLs, dependency review, logs, alerts, rollback.

## Prerequisites

Do not start this sprint until:

- Sprint 01 product contract is complete.
- Sprint 02 Firestore rules tests pass.
- Sprint 03 invite/idempotency risks are handled.
- Sprint 04 bounded reads and indexes are handled.
- Sprint 05 UX state inventory is complete.
- Sprint 06 operational docs exist.
- Sprint 07 CI gates are real.

## Tasks

### 1. Create Release Candidate Checklist

Create `docs/release-candidate-checklist.md` with:

- release version/date
- commit SHA
- environment
- Firebase project
- deployed URL
- smoke tester
- rollback command/path
- known risks
- ship/hold decision

### 2. Run Full Workflow QA

Test:

- signup
- signin
- create pocket
- invite link
- join pocket as second user
- add funds
- add expense
- edit own transaction
- provider edits spender transaction if product contract allows
- spender blocked from editing provider transaction
- delete transaction
- all transactions pagination
- filters
- filtered export
- profile update
- language switch
- Arabic RTL route
- leave pocket
- delete pocket
- delete account
- logout/back-button private data behavior

### 3. Run Load And Scale QA

Use emulator or staging data.

Seed:

- 1 user with 1 pocket and 50 transactions
- 2 users with 1 pocket and 1,000 transactions
- optional 10,000 transactions for stress
- long pocket names
- long user names
- large amounts
- Arabic descriptions

Measure:

- dashboard load
- all transactions initial load
- load more latency
- add transaction latency
- edit/delete latency
- export behavior
- browser memory and console errors

### 4. Run Security QA

Manual and automated checks:

- User C cannot read User A/B pocket.
- User C cannot query transactions by pocket ID.
- User B cannot mutate User A transaction unless allowed.
- Logged-out dashboard route redirects.
- Browser back after logout does not show fresh private data.
- Direct Firestore writes fail where they should.
- Client cannot forge audit records.
- Logs/Sentry do not contain email/password/token/private payloads.

### 5. Run Mobile/Responsive QA

Viewports:

- 320x700
- 375x812
- 390x844
- 430x932
- 768x1024
- 1440x900

Check:

- no horizontal overflow
- text does not overlap
- bottom nav does not block actions
- modals/sheets fit
- filters are reachable
- keyboard does not trap important buttons
- touch targets are usable

### 6. Run Production Readiness Checks

Verify:

- env vars configured
- no real secrets in repo
- Sentry DSN set or intentionally disabled
- Firebase rules deployed
- Firestore indexes deployed
- cleanup function deployed and monitored
- backups configured or documented
- privacy/terms match actual behavior
- rollback path tested
- README accurate

### 7. Record Ship/Hold Decision

At the end, write:

- `docs/release-notes/YYYY-MM-DD-release-candidate.md`

Include:

- what changed
- tests run
- known risks
- unresolved issues
- ship/hold decision
- next sprint/backlog

## Acceptance Criteria

- Release candidate checklist exists.
- Full workflow QA is recorded.
- Load/stress QA results are recorded.
- Security QA results are recorded.
- Mobile/responsive QA results are recorded.
- Production readiness checklist passes or documented hold issues exist.
- Release notes exist.

## Required Commands

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run build
npm run test:e2e
npm run analyze
```

If available:

```bash
firebase emulators:exec --only firestore "npm run test:rules"
npm audit --audit-level=high
```

## Done Means

PairBudget has a recorded release decision based on product behavior, security, scalability, UX, tests, observability, and rollback readiness.

