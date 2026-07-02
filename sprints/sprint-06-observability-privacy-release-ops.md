# Sprint 06 - Observability, Privacy, And Release Operations

## Goal

Make production operation boring: useful logs, safe telemetry, privacy-aware exports/deletion, backups, rollback, and release ownership.

Vault basis:

- Web Dev & SEO: logging, monitoring, alerts, rollback strategy, post-launch metrics.
- Security Best Practices: logs must not contain tokens, cookies, emails, phone numbers, or private payloads.
- App Development Standards: deployment/ops need env docs, monitoring, backups, rollback, smoke tests, and privacy policy alignment.
- System Design & Scaling: production is hard to debug without logs, metrics, traces, alerts, and p95/p99 latency.

## Current State

Good:

- Sentry is installed and initialized.
- `logger` can forward warn/error events to `NEXT_PUBLIC_LOGGER_ENDPOINT`.
- Cloud Function cleanup logs start/end counts.
- CI exists.
- Security headers exist.

Needs hardening:

- Sentry has no `beforeSend` redaction.
- Logger sends raw context/error payloads to a remote endpoint when configured.
- Some log contexts include emails or UIDs.
- Audit log writes are not yet reliable/trusted.
- No documented release runbook, rollback plan, backup/restore plan, or incident checklist.
- Lighthouse workflow exists but its config is missing.
- `.env.local` exists locally; verify it is never committed and keep `.env.example` current.

## Files To Change

- `src/lib/logger.ts`
- `instrumentation-client.ts`
- `sentry.server.config.ts`
- `sentry.edge.config.ts`
- `functions/src/index.ts`
- `next.config.ts`
- `.env.example` if missing
- `README.md`
- Add `docs/release-runbook.md`
- Add `docs/privacy-data-map.md`
- Add `docs/backup-restore.md`

## Tasks

### 1. Add Log Redaction

Create a shared redaction utility for logs/Sentry.

Redact keys containing:

- password
- token
- secret
- cookie
- csrf
- authorization
- email
- phone
- inviteCode when not needed
- private profile payloads

Logger should:

- serialize errors safely
- avoid full stack traces in browser remote logs unless needed
- cap payload size
- add app version/release when available

### 2. Add Sentry Redaction And Tags

In Sentry configs:

- add `beforeSend`
- remove/redact sensitive keys
- add environment
- add release if available
- keep replay disabled by default unless privacy-reviewed

Document what Sentry receives.

### 3. Define Monitoring Signals

Create `docs/release-runbook.md` with:

- deploy owner
- smoke test route list
- rollback method
- Sentry dashboard link placeholder
- Firebase console link placeholder
- expected alerts

Monitor:

- auth failures spike
- Firestore permission denied spike
- transaction add failures
- join pocket failures
- export failures
- cleanup function failures
- p95/p99 page or action latency if available

### 4. Data Map And Privacy

Create `docs/privacy-data-map.md`:

- data collected: email, display name, pocket names, roles, transactions, categories, descriptions, language, currency, audit events
- purpose
- storage location
- retention
- deletion behavior
- third-party processors: Firebase/Google, Vercel if deployed there, Sentry if enabled
- export behavior
- support contact placeholder

### 5. Backup And Restore Plan

Create `docs/backup-restore.md`:

- Firestore backup method
- export cadence
- restore test cadence
- what is excluded
- how to pause cleanup before restore
- RTO/RPO targets

MVP suggested targets:

- RTO: same day for owner-operated app
- RPO: 24 hours if backups are daily
- review after real users

### 6. Cache And Private Data Headers

Review `next.config.ts` and app behavior:

- private shell routes should avoid stale sensitive data
- document what Firebase SDK caches locally
- ensure logout clears local Firebase/auth caches as intended
- consider `Cache-Control: no-store` for protected app pages if using server responses later

### 7. Production Config Fail-Fast

Document required env vars:

- Firebase public config
- Sentry DSN if enabled
- logger endpoint if used
- emulator flags

Add `.env.example` if missing.

## Acceptance Criteria

- Log/Sentry redaction exists and is tested.
- Release runbook exists.
- Privacy data map exists.
- Backup/restore plan exists.
- Env example exists and contains no real secrets.
- Cleanup function has documented monitoring and failure response.
- README points to operational docs.

## Required Tests

Unit tests:

- redaction removes sensitive keys recursively
- logger caps payload size
- Sentry `beforeSend` removes sensitive fields

Manual tests:

- trigger a fake handled error and inspect logged payload
- sign out and verify private state clears
- simulate cleanup function failure in emulator or local test if practical

Run:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Done Means

If PairBudget breaks in production, the maintainer can see what happened without leaking user data, and can roll back or recover using written steps.

