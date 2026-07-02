# PairBudget 0.1.0-rc.1

Date: 2026-07-02  
Commit: `f21e980e0fc4247a4d2e9fea8359b34f13abe090` plus uncommitted sprint changes  
Decision: **HOLD**

## What Changed

This release candidate includes the launch hardening work from Sprints 01-08:

- Product/data contract, role semantics, export scope, and deletion behavior documented.
- Firestore rules tightened for profile privacy, pocket isolation, transaction permissions, audit logs, and invite-code writes.
- Abuse controls and idempotent transaction IDs added for risky client mutations.
- Dashboard/history/export reads bounded; Firestore index manifest added.
- UX state inventory, RTL/mobile smoke coverage, and accessibility/responsive fixes added.
- Logger and Sentry redaction added, with release/runbook/backup/privacy docs.
- CI gates added for audit, lint, typecheck, coverage, Firestore rules, build, and Playwright smoke.
- Launch candidate checklist and QA decision record added.

## Tests Run

Automated checks run locally for this release-candidate pass:

- `npm run lint` - passed.
- `npm run typecheck` - passed.
- `npm run test:coverage` - passed, 39 tests with baseline coverage thresholds.
- `npm run build` - passed.
- `npm run test:e2e` - passed, 30 Playwright smoke tests across mobile/tablet/desktop.
- `npm run analyze` - passed as a production build, but no bundle report was generated because `@next/bundle-analyzer` is not compatible with the current Turbopack build. Use `next build --webpack` or Next's Turbopack analyzer for a real report.
- `npx firebase emulators:exec --only firestore "npm run test:rules"` - passed, 13 rules tests.
- `npm run security:audit` - passed for `--audit-level=high`; moderate advisories remain.

## QA Results

Full workflow QA status:

- Public routes, auth shell, locale routing, privacy/terms, protected-route redirect, invalid invite, and Arabic RTL smoke checks passed.
- Full seeded Firebase flows were not run in this local pass: signup, signin, pocket create/join, two-user invite, transaction add/edit/delete, profile update, leave/delete pocket, delete account, logout/back-button private-data behavior.

Load/stress QA status:

- Not run against seeded emulator or staging datasets.
- First expected bottleneck is transaction history scale: all-transactions paging, filter/search over loaded rows, and export duration/memory.
- Current mitigations are bounded reads, declared indexes, export cap, and no unsafe missing-index fallback.

Security QA status:

- Firestore rules tests passed for unrelated pocket/transaction access, transaction permission boundaries, immutable fields, audit log protection, public/private profile separation, invite direct-write denial, full-pocket join denial, and forged transaction mutation IDs.
- Log/Sentry redaction unit tests passed.
- Manual Sentry payload inspection and browser-back-after-logout private-data checks remain pending.

Mobile/responsive QA status:

- Automated smoke passed on mobile, tablet, and desktop projects.
- Mobile auth overflow found by the release gate was fixed.
- Manual authenticated checks for bottom nav, sheets/modals, filters, long labels, and seeded transaction rows remain pending.

Production readiness status:

- Operational docs exist for release, rollback, backup/restore, privacy data map, and QA checklist.
- `.env.example` exists and `.env.local` is ignored.
- Production env, Sentry DSN decision, Firebase rule/index deploy, cleanup deploy/monitoring, backup schedule, restore test, and rollback test are not verified in this local pass.

## Known Risks

- This candidate is based on a dirty working tree, not a clean tagged commit.
- Full manual workflow QA has not been completed against seeded staging users.
- Load/stress QA has not been run with 50, 1,000, or 10,000 transaction datasets.
- Production deployment readiness is documented but not verified.
- Moderate npm advisories remain in transitive dependencies; high-severity audit gate passes.
- Support contact placeholders remain in privacy/ops docs.

## Unresolved Issues

- Create seeded emulator/staging data for two-user workflow QA.
- Add authenticated Playwright coverage for pocket creation/join, transactions, profile, export, logout/back button, and deletion flows.
- Add load-test script or repeatable manual procedure for 50/1,000/10,000 transaction datasets.
- Verify backup schedule and run one restore test before launch.
- Verify real deployment rollback path.
- Decide whether Sentry DSN is enabled in production, then inspect a redacted handled error.
- Replace support contact placeholders with the real support/privacy contact.

## Next Sprint / Backlog

- Seeded emulator-backed full E2E suite.
- Staging load test harness.
- Release automation that stamps version, commit SHA, Firebase project, and deployment URL into the release checklist.
- Monitoring alert thresholds after real traffic.
- Raise coverage thresholds after auth and pocket service/UI tests expand.

## Ship/Hold Decision

**HOLD** until seeded full workflow QA, load QA, backup/restore verification, and production deployment/rollback checks are completed.
