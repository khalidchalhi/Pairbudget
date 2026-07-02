# PairBudget Release Candidate Checklist

## Candidate Metadata

| Field | Value |
|---|---|
| Release version/date | `0.1.0-rc.1` / `2026-07-02` |
| Commit SHA | `f21e980e0fc4247a4d2e9fea8359b34f13abe090` plus uncommitted sprint changes |
| Environment | Local production build and Playwright smoke server |
| Firebase project | `pairbudget-55357` from local `.env.local`; emulator project `demo-no-project` for rules tests |
| Deployed URL | Not deployed during this pass |
| Smoke tester | Codex local automation |
| Rollback command/path | Vercel: promote last known-good deployment. Firebase: redeploy previous `firestore.rules`, `firestore.indexes.json`, and functions commit. Details in [`release-runbook.md`](release-runbook.md). |
| Known risks | Full two-user Firebase workflow QA and load/stress QA were not executed against seeded staging data in this pass. Moderate npm advisories remain in transitive tooling/runtime dependencies. |
| Ship/hold decision | **HOLD** until seeded staging full workflow, restore/backup verification, and deployment readiness checks are completed by the maintainer. |

## Full Workflow QA Record

| Flow | Status | Evidence / notes |
|---|---|---|
| Signup | Not run manually | Covered only by component/unit-level checks and `test:e2e:full` placeholder. Requires seeded Firebase/emulator auth flow. |
| Signin | Not run manually | Public auth shell opens in smoke tests; credential flow requires seeded Firebase/emulator auth flow. |
| Create pocket | Not run manually | Service and rules coverage exist; end-to-end flow remains behind `RUN_E2E_FULL`. |
| Invite link | Partially automated | Missing-code and anonymous-code paths pass in Playwright smoke. Valid two-user invite flow not run. |
| Join pocket as second user | Not run manually | Requires seeded second auth user. |
| Add funds | Not run manually | Service/unit coverage exists; full UI flow remains behind `RUN_E2E_FULL`. |
| Add expense | Not run manually | Service/unit coverage exists; full UI flow remains behind `RUN_E2E_FULL`. |
| Edit own transaction | Not run manually | Service/rules coverage exists. |
| Provider edits spender transaction | Automated rule coverage | Firestore rules test allows provider to edit spender transaction. |
| Spender blocked from editing provider transaction | Automated rule coverage | Firestore rules test blocks spender edit of provider transaction. |
| Delete transaction | Not run manually | Service/rules coverage exists; full UI flow pending. |
| All transactions pagination | Not run manually | Bounded query behavior is documented and unit tested. |
| Filters | Not run manually | UI smoke pending authenticated seeded data. |
| Filtered export | Unit tested | Export cap and behavior covered by unit tests. |
| Profile update | Not run manually | Full UI flow pending seeded auth. |
| Language switch | Partially automated | Locale routes and Arabic `dir="rtl"` pass in Playwright smoke. |
| Arabic RTL route | Automated | Playwright smoke passes mobile/tablet/desktop. |
| Leave pocket | Not run manually | Service/audit path exists; full UI flow pending. |
| Delete pocket | Not run manually | Service/audit path exists; full UI flow pending. |
| Delete account | Not run manually | Service path exists; full UI flow pending recent-login auth. |
| Logout/back-button private data behavior | Partially automated | Logged-out protected route redirects pass in smoke tests. Browser back after live logout still needs seeded auth session. |

## Load And Scale QA Record

| Scenario | Status | Result / note |
|---|---|---|
| 1 user, 1 pocket, 50 transactions | Not run | Requires emulator or staging seed script/data. |
| 2 users, 1 pocket, 1,000 transactions | Not run | Requires seeded multi-user dataset. |
| Optional 10,000 transaction stress | Deferred | Out of MVP release candidate unless staging resources are available. |
| Long pocket names | Not run manually | UI responsive smoke does not seed long authenticated data. |
| Long user names | Not run manually | UI responsive smoke does not seed long authenticated data. |
| Large amounts | Unit/service coverage only | Manual UI rendering pending. |
| Arabic descriptions | Not run manually | RTL route is covered, seeded Arabic transaction rows pending. |

First likely bottleneck: Firestore transaction history reads and client-side filtering/export on large pockets. Current mitigation: dashboard and history reads are bounded, indexes are declared, export is capped, and missing-index unbounded fallback was removed.

Metrics to collect during seeded QA:

- Dashboard initial load p95/p99.
- All Transactions initial load p95/p99.
- Load more p95/p99.
- Add/edit/delete mutation latency p95/p99.
- Export duration and memory use at 50, 1,000, and optional 10,000 transactions.
- Browser console errors and memory after 10 minutes on dashboard/history.

## Security QA Record

| Check | Status | Evidence / notes |
|---|---|---|
| User C cannot read User A/B pocket | Automated | Firestore rules tests pass. |
| User C cannot query transactions by pocket ID | Automated | Rules deny unrelated transaction read; query behavior should be spot-checked in emulator/staging. |
| User B cannot mutate User A transaction unless allowed | Automated | Rules tests block spender edit of provider transaction. |
| Logged-out dashboard route redirects | Automated | Playwright smoke passes across mobile/tablet/desktop. |
| Browser back after logout does not show fresh private data | Not run manually | Requires live seeded auth session. |
| Direct Firestore writes fail where they should | Automated | Rules tests cover profiles, transactions, invites, joins, and audit logs. |
| Client cannot forge audit records | Automated | Rules tests block audit log create/read/delete. |
| Logs/Sentry redact sensitive payloads | Unit tested | Redaction/logger/Sentry tests pass. Manual live Sentry inspection pending. |

## Mobile And Responsive QA Record

Automated Playwright smoke passed on:

- Mobile Chrome / Pixel 5.
- Tablet Chrome / 768x1024.
- Desktop Chrome.

Manual viewport checklist still required for:

- 320x700.
- 375x812.
- 390x844.
- 430x932.
- 768x1024.
- 1440x900.

Automated coverage includes:

- No horizontal overflow on public landing and legal routes.
- Mobile auth shell no horizontal overflow.
- Arabic route sets RTL direction.
- Invalid invite recovery route loads.
- Offline public shell remains visible.

Manual authenticated responsive checks still required for:

- Bottom nav blocking actions.
- Modal/sheet fit.
- Filters reachable.
- Keyboard not trapping important buttons.
- Authenticated dashboard/all-transactions/profile with realistic long data.

## Production Readiness

| Check | Status | Notes |
|---|---|---|
| Env vars configured | Local only | `.env.example` documents required vars. Production env must be confirmed in host. |
| No real secrets in repo | Pass by configuration | `.env.local` is ignored; no committed secret file found in this pass. |
| Sentry DSN set or intentionally disabled | Hold | Must be decided in production host. Redaction is implemented either way. |
| Firebase rules deployed | Hold | Deploy after final commit. |
| Firestore indexes deployed | Hold | Deploy `firestore.indexes.json` after final commit. |
| Cleanup function deployed and monitored | Hold | Function exists and runbook documents alert/failure response. Deployment not verified. |
| Backups configured or documented | Documented | Backup/restore plan exists; actual backup schedule/restore test pending. |
| Privacy/terms match actual behavior | Pass with caveat | Legal pages and privacy data map match MVP behavior; support contact placeholders remain. |
| Rollback path tested | Hold | Runbook documents rollback; no real deployment rollback was tested. |
| README accurate | Pass | README points to operational docs and QA checklist. |

## Decision

**HOLD.** The codebase passes automated local release gates, but this candidate should not be promoted until the maintainer completes seeded staging QA for full auth/pocket/transaction flows, load data, backup/restore, and deployment/rollback readiness.
