# PairBudget QA Checklist

Use this checklist before a release candidate is promoted. Record browser, viewport, environment, release version, and tester.

## Automated Gates

- `npm run lint`
- `npm run typecheck`
- `npm run test:coverage`
- `firebase emulators:exec --only firestore "npm run test:rules"`
- `npm run build`
- `npm run test:e2e`
- `npm audit --audit-level=high`
- Lighthouse CI on `/en`, `/en/privacy`, and `/en/terms`

Initial global coverage thresholds are set slightly below the current measured baseline so the gate catches regressions now: statements 55, branches 40, functions 60, and lines 55. Raise them after auth and pocket service tests are expanded.

`npm run test:e2e` builds and starts the app with `NEXT_PUBLIC_E2E_SMOKE=true`, which disables the live Firebase auth subscription only in non-production smoke runs. Full Firebase auth coverage belongs in `npm run test:e2e:full` with seeded emulator or project data.

## Auth Flows

- Sign up with valid email, strong password, name, and terms consent.
- Sign up rejects missing terms, weak password, invalid email, and duplicate email.
- Sign in with valid credentials.
- Sign in rejects invalid credentials with safe copy.
- Sign out clears private UI state and returns to public landing.
- Open `/en/dashboard`, `/en/profile`, `/en/pocket-setup`, and `/en/all-transactions` while logged out; each redirects to the public landing or login flow.

## Pocket Flows

- Create a pocket as provider.
- Create a pocket as spender.
- Join by invite link.
- Join by invite code.
- Switch between multiple pockets.
- Attempt invalid, missing, or already-used invite code paths.
- Leave a pocket.
- Delete a pocket as provider.
- Delete a shared test pocket as a spender and verify that the provider sees it is unavailable.

## Transactions

- Add funds as provider.
- Add funds as spender.
- Add expense as provider.
- Add expense as spender.
- Edit own transaction.
- Provider edits spender transaction.
- Spender edits provider transaction. Check that the original author is still shown.
- Delete own transaction.
- Provider deletes spender transaction.
- Spender deletes provider transaction. Check the balance from both accounts.
- Transaction date order remains stable after edit.

## Export And Privacy

- Export My Data downloads a ZIP with the current user's profile and user-created transactions.
- Filtered CSV export reflects only the active filters.
- No full-pocket export appears in the MVP UI.
- Sentry/log redaction spot check: emails, tokens, cookies, invite codes, user IDs, and private profile payloads are redacted.
- Browser console does not show unexpected errors on public, auth, dashboard, export, or logout flows.

## Profile And Deletion

- Update display name.
- Update language preference.
- Confirm public display names update without exposing email.
- Delete account after recent login.
- Delete account failure for stale auth asks for reauthentication.

## Responsive And Accessibility

- Mobile: 320x700, 375x812, 390x844, 430x932.
- Tablet: 768x1024.
- Desktop: 1440x900 and one wide viewport.
- No horizontal document scroll on public, auth, dashboard, all-transactions, profile, and pocket setup routes.
- Touch targets are usable on mobile.
- Keyboard can reach auth fields, modal controls, transaction actions, and profile controls.
- Focus remains trapped inside modals.
- Arabic route sets `dir="rtl"` and mirrors layout without overlapping text.
- French text fits buttons, cards, and forms without clipping.
- Mobile bottom navigation is visible for authenticated dashboard flows.
- Desktop sidebar quick actions are visible for authenticated dashboard flows.

## Network And Device Conditions

- Offline before sign-in shows safe retry/error state.
- Offline during dashboard subscription shows degraded/offline banner.
- Slow network keeps loading and waiting states visible.
- Refresh on protected routes preserves or restores the expected auth state.

## Security And Dependency Review

- Review lockfile changes in PRs; unexpected transitive dependency churn needs an explanation.
- `npm audit --audit-level=high` passes or has a documented false-positive/accepted-risk note.
- Dependabot alerts are reviewed before release.
- Secret scanning is enabled in GitHub repository settings where available.
- `.env.local` and production secrets are not committed.
