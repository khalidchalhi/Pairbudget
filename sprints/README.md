# PairBudget Improvement Sprint Plan

Created: 2026-07-02

## Purpose

This folder converts the relevant Obsidian vault standards into an implementation roadmap for PairBudget.

The plan compares:

- Vault standards from `C:\Users\khali\Desktop\KV\Knowledge\Engineering\System Design & Scaling.md`
- Vault standards from `C:\Users\khali\Desktop\KV\Knowledge\Engineering\App Development Standards.md`
- Vault standards from `C:\Users\khali\Desktop\KV\Knowledge\Engineering\Security Best Practices.md`
- Vault standards from `C:\Users\khali\Desktop\KV\Knowledge\Engineering\Web Dev & SEO.md`
- Vault standards from `C:\Users\khali\Desktop\KV\Knowledge\Engineering\Responsive SaaS CRM UI Patterns.md`
- Vault standards from `C:\Users\khali\Desktop\KV\Knowledge\Design\UI UX Best Practices.md`
- PairBudget codebase at `C:\Users\khali\Desktop\PROJECTS\Dev\budget tracking\pairbudget`

## Current PairBudget Baseline

PairBudget already has a useful foundation:

- Next.js app router with locale routing.
- Firebase Auth and Firestore.
- Zustand auth and pocket state.
- Firestore real-time listeners.
- Mobile-first dashboard and bottom navigation.
- Three locales: English, French, Arabic.
- Unit tests with Vitest.
- Playwright e2e skeleton.
- Sentry wiring.
- Security headers in `next.config.ts`.
- Scheduled Firebase cleanup function for stale soft-deleted pockets.
- Some client-side rate limiting.
- Some audit log intent through `src/lib/audit.ts`.

## Main Gaps Found

| Area | Current state | Gap |
|---|---|---|
| Product contracts | README says Provider can edit any transaction | `firestore.rules` only allows transaction owner updates/deletes, so provider management can fail |
| User privacy | Any signed-in user can read any `users/{userId}` doc | User docs include email/profile fields; use public profiles or tighter read rules |
| Audit trail | `writeAuditLog()` writes `audit-logs` from client | `firestore.rules` has no `audit-logs` match, so writes are denied by default; client-forged audit is also not production-grade |
| Invite flow | `joinPocket()` reads by invite code then updates pocket | Race condition can let two users join a pocket at the same time; invite codes need uniqueness and transaction safety |
| Rate limiting | In-memory browser/client rate limiter | Easy to bypass and not shared across devices or sessions |
| Data scaling | Pagination exists, but missing-index fallback loads all pocket transactions | This is useful during development but dangerous at scale |
| Export | Dashboard export is user-owned; transaction page export only exports loaded/filtered rows | Define exact export promise: user export, pocket export, filtered export, or full history export |
| Cleanup | Cloud function deletes stale pockets and related transactions | Needs operational docs, monitoring, failure alert, and restore/retention decision |
| CI | CI runs lint/typecheck/tests/build | Lighthouse workflow references `.lighthouserc.json`, but the config file is missing |
| E2E | Critical flows are skipped unless `RUN_E2E_FULL` is set | Need a repeatable emulator-backed test path and protected URL checks |
| UX states | Loading/empty/error states exist in many screens | Permission-denied, offline/degraded, long labels, RTL, and mobile touch QA need a systematic pass |
| Observability | Sentry initialized | Need event redaction, release tagging, smoke alerts, and production runbook |
| Docs drift | `CLAUDE.md` says Next.js 15.3.4 | `package.json` uses Next.js 16.2.4 |

## Sprint Order

1. `sprint-01-product-and-data-model-alignment.md`
2. `sprint-02-firestore-security-audit-trail.md`
3. `sprint-03-abuse-control-and-idempotency.md`
4. `sprint-04-data-scaling-and-performance.md`
5. `sprint-05-ux-states-accessibility-responsive.md`
6. `sprint-06-observability-privacy-release-ops.md`
7. `sprint-07-testing-ci-and-quality-gates.md`
8. `sprint-08-launch-hardening-and-load-qa.md`

## Global Rules For Every Sprint

- Keep private financial data scoped by authenticated user and pocket membership.
- Backend/Firestore rules are the source of truth. UI hiding is only UX.
- Every mutating flow must have validation, authorization, safe error handling, and retry behavior.
- Every important screen needs loading, empty, filtered empty, error, unauthorized, and success behavior.
- Mobile must be checked as a first-class surface, not a compressed desktop view.
- Logs, Sentry events, audit events, and exports must not leak unnecessary PII.
- Every sprint must end with lint, typecheck, unit tests, and build passing.
- When a sprint changes auth, rules, exports, deletion, or privacy behavior, add negative tests.

## Standard Verification Commands

Run these at minimum after each sprint:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

When the sprint touches browser flows:

```bash
npm run test:e2e
```

When the sprint touches performance:

```bash
npm run analyze
```

When Firebase emulator tests are added:

```bash
firebase emulators:exec --only firestore "npm run test:rules"
```

