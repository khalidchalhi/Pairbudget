# Sprint 07 - Testing, CI, And Quality Gates

## Goal

Turn PairBudget's test and CI setup into a reliable release gate.

Vault basis:

- App Development Standards: test risky paths first: auth, permissions, data writes, exports, and daily workflows.
- Security Best Practices: protected URL/logout tests, IDOR negative tests, dependency review, secret scanning.
- Web Dev & SEO: pre-deployment checks, Lighthouse/performance, monitoring, rollback.

## Current State

Good:

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run test:coverage`
- `npm run build`
- Playwright exists.
- CI workflow runs lint, typecheck, coverage, build.
- Dependabot workflow exists.

Gaps:

- E2E tests are skipped unless `RUN_E2E_FULL` is set.
- No emulator-backed rules test gate yet.
- Lighthouse workflow references `.lighthouserc.json`, but the config file is missing.
- No visible coverage thresholds.
- No CI security gate for dependency audit or secret scan.
- No multi-viewport Playwright matrix.
- No test proving logout/protected URL behavior.

## Files To Change

- `package.json`
- `.github/workflows/ci.yml`
- `.github/workflows/lighthouse.yml`
- Add `.lighthouserc.json`
- `playwright.config.ts`
- `e2e/tests/*.spec.ts`
- Add rules tests
- Add `docs/qa-checklist.md`

## Tasks

### 1. Add Lighthouse Config Or Remove Broken Workflow

Preferred:

- create `.lighthouserc.json`
- define URLs to test
- define budgets
- run against built app

Example pages:

- `/en`
- `/en/privacy`
- `/en/terms`
- optionally auth modal state if testable

Do not run private dashboard Lighthouse without seeded auth unless a test auth path exists.

### 2. Add Firebase Emulator Test Gate

Add:

- rules unit tests
- `npm run test:rules`
- CI step using Firebase emulator if practical

Minimum tested areas:

- profile privacy
- pocket membership isolation
- transaction owner/provider permission
- audit log protection
- invite code direct-write denial

### 3. Make E2E Useful In CI

Split e2e into:

- smoke tests that run without Firebase real project
- full Firebase tests that require seeded emulator/project

Potential scripts:

```json
"test:e2e:smoke": "playwright test --grep @smoke",
"test:e2e:full": "cross-env RUN_E2E_FULL=1 playwright test"
```

Add smoke coverage:

- landing page loads
- auth modal opens
- locale routes load
- privacy/terms load
- protected route redirects when logged out
- invalid invite page handles missing/invalid code

### 4. Add Multi-Viewport Playwright Matrix

Projects:

- Mobile Chrome
- Desktop Chrome
- optional tablet viewport

Critical checks:

- no horizontal scroll
- bottom nav visible on mobile
- desktop sidebar visible on desktop
- Arabic route sets RTL direction

### 5. Add Coverage Thresholds

Set practical initial thresholds.

Recommended starting point:

- statements: 70
- branches: 60
- functions: 70
- lines: 70

Raise after core services are covered.

### 6. Add Security And Dependency Gates

Add one or more:

- `npm audit --audit-level=high`
- GitHub Dependabot alerts
- secret scanning through GitHub or local tool
- lockfile review rule in docs

Do not block on noisy moderate issues unless reviewed.

### 7. Add QA Checklist

Create `docs/qa-checklist.md` with:

- auth flows
- pocket create/join/switch
- add/edit/delete transaction
- export
- profile update
- delete account
- protected URL checks
- offline/slow network
- mobile/tablet/desktop
- Arabic RTL
- console clean
- Sentry/log redaction spot check

## Acceptance Criteria

- CI no longer references missing config.
- At least one e2e smoke suite can run reliably without manual env setup.
- Rules tests exist and can be run locally.
- Protected URL/logout behavior is tested.
- Multi-viewport checks exist.
- Coverage thresholds are configured or documented as deferred with reason.
- QA checklist exists.

## Required Tests

Run:

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run build
npm run test:e2e
```

If added:

```bash
firebase emulators:exec --only firestore "npm run test:rules"
npm audit --audit-level=high
```

## Done Means

CI proves the app is safe enough to ship instead of only proving TypeScript compiles.

