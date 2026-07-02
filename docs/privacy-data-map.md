# PairBudget Privacy Data Map

## Data Collected

| Data | Purpose | Storage | Retention | Deletion behavior |
|---|---|---|---|---|
| Email address | Authentication, account recovery, legal contact linkage | Firebase Authentication, private `users/{uid}` | Until account deletion | Removed from Firestore user profile during account deletion; Firebase Auth record is deleted after data cleanup |
| Display name | Show participants in app UI | Private `users/{uid}`, public `publicUsers/{uid}` | Until account deletion or profile update | Private and public profile records are deleted during account deletion |
| Pocket names | Identify shared budgets | Firestore `pockets/{pocketId}` | Until pocket deletion and cleanup | Soft-deleted with pocket, then cleaned after retention window |
| User roles | Enforce provider/spender permissions | Firestore `pockets/{pocketId}.roles` | Until user leaves or pocket is deleted | Removed when user leaves; deleted with pocket |
| Transactions | Shared expense and funding history | Firestore `transactions/{transactionId}` | Until user or pocket deletion | User-created transactions are deleted during account deletion; pocket transactions are deleted when the last participant leaves or cleanup runs |
| Categories and descriptions | Transaction organization and notes | Firestore `transactions/{transactionId}` | Same as transactions | Deleted with transaction |
| Language preference | Localized app experience | Private `users/{uid}` | Until account deletion or profile update | Deleted with user profile |
| Currency preference | Currency display defaults | Private `users/{uid}` | Until account deletion or profile update | Deleted with user profile |
| Audit events | Accountability for destructive or role-changing actions | Firestore `audit-logs` via trusted Cloud Function | Retention policy to be defined before broad launch | Not user-readable or client-writable; legal/support review required before deletion |
| Logs and error telemetry | Debug production failures and monitor health | Browser console, optional logger endpoint, Sentry if enabled, Firebase Cloud Functions logs | Provider-specific retention | Sensitive keys and user identifiers are redacted before app logger/Sentry send |

## Third-Party Processors

- Firebase / Google: Authentication, Firestore, Cloud Functions, logs, and optional Firestore backups.
- Vercel, if deployed there: Next.js hosting, deployment logs, and platform metrics.
- Sentry, if `NEXT_PUBLIC_SENTRY_DSN` is configured: sanitized error events and performance traces.
- Optional logger endpoint, if `NEXT_PUBLIC_LOGGER_ENDPOINT` is configured: sanitized warning/error payloads.

## Export Behavior

- Export My Data creates a ZIP containing the current user's private profile and transactions created by that user.
- Export Filtered CSV exports only the currently visible filtered transaction list.
- Full-pocket export is not exposed in the MVP.
- Export logs are redacted and should not include the exported payload.

## Deletion Behavior

- Account deletion removes the user's private profile, public profile, memberships, and user-created transactions before deleting the Firebase Auth record.
- Leaving the final pocket soft-deletes the pocket and schedules related cleanup.
- Soft-deleted pockets are cleaned by `cleanupSoftDeletedData` after the retention window.
- Logout calls Firebase sign-out and clears known Firebase local/session storage, IndexedDB auth cache, and auth cookies from the browser.

## Local Caching

Firebase Auth and Firestore may cache session and offline state in browser storage and IndexedDB. PairBudget clears known Firebase auth caches on sign-out and emergency reset paths, but browser/device backups are outside app control.

Protected app routes set `Cache-Control: no-store, max-age=0` at the Next.js header layer so future server-rendered private shells do not become stale in shared caches.

## Support Contact

Support/privacy requests: `TODO: support@example.com`
